//! LAN sync: this desktop acts as a one-shot WebSocket server that streams a
//! consistent copy of the local database(s) to the mobile app over Wi-Fi.
//!
//! Lifecycle (all driven from the Settings UI):
//!   start_sync()  -> binds a WS server, mints a pairing token, returns the QR.
//!   <mobile scans, connects, authenticates, receives files>
//!   stop_sync()   -> tears the server down (also happens automatically on a
//!                    successful transfer, making the token single-use).
//!
//! Progress is reported to the frontend via the "sync://status" Tauri event.

mod protocol;
mod snapshot;

use crate::error::{AppError, AppResult};
use futures_util::{SinkExt, StreamExt};
use protocol::{FileMeta, Manifest};
use serde::Serialize;
use std::sync::Mutex;
use tauri::{async_runtime::JoinHandle, AppHandle, Emitter, State};
use tokio::net::TcpListener;
use tokio_tungstenite::tungstenite::Message;

/// Managed state: the currently-running sync session, if any.
#[derive(Default)]
pub struct SyncState {
    session: Mutex<Option<Session>>,
}

struct Session {
    handle: JoinHandle<()>,
}

/// What `start_sync` hands back to the UI: everything needed to show the QR and
/// a manual fallback.
#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct SyncSession {
    pub ip: String,
    pub port: u16,
    pub token: String,
    pub uri: String,
    pub qr_svg: String,
}

/// Status events pushed to the frontend. `phase` drives the UI; `message`
/// carries human-readable detail for errors.
#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct StatusEvent {
    phase: &'static str, // waiting | connected | sending | completed | error
    message: Option<String>,
}

fn emit(app: &AppHandle, phase: &'static str, message: Option<String>) {
    let _ = app.emit("sync://status", StatusEvent { phase, message });
}

/// Start the sync server and return the pairing info. If a session is already
/// running it's replaced (fresh token).
#[tauri::command]
pub async fn start_sync(app: AppHandle, state: State<'_, SyncState>) -> AppResult<SyncSession> {
    stop_sync(state.clone()).await?; // clear any previous session

    // Bind to all interfaces on an OS-assigned port so we don't clash.
    let listener = TcpListener::bind("0.0.0.0:0").await?;
    let port = listener.local_addr()?.port();

    let ip = local_ip_address::local_ip()
        .map_err(|e| AppError::Other(format!("could not find LAN IP: {e}")))?
        .to_string();

    let token = protocol::new_token();
    let uri = protocol::pairing_uri(&ip, port, &token);
    let qr_svg = protocol::qr_svg(&uri)
        .map_err(|e| AppError::Other(format!("QR generation failed: {e}")))?;

    // Spawn the accept loop. It runs until aborted or a successful transfer.
    let app_for_task = app.clone();
    let token_for_task = token.clone();
    let handle = tauri::async_runtime::spawn(async move {
        accept_loop(listener, token_for_task, app_for_task).await;
    });

    *state.session.lock().unwrap() = Some(Session { handle });

    emit(&app, "waiting", None);

    Ok(SyncSession {
        ip,
        port,
        token,
        uri,
        qr_svg,
    })
}

/// Stop the running session (if any) and drop its token.
#[tauri::command]
pub async fn stop_sync(state: State<'_, SyncState>) -> AppResult<()> {
    if let Some(session) = state.session.lock().unwrap().take() {
        session.handle.abort();
    }
    Ok(())
}

/// Accept connections until one authenticates and completes a transfer. Wrong
/// tokens are rejected without stopping the server (keep waiting for the real
/// device).
async fn accept_loop(listener: TcpListener, token: String, app: AppHandle) {
    loop {
        let Ok((stream, _peer)) = listener.accept().await else {
            continue;
        };
        match handle_connection(stream, &token, &app).await {
            Ok(true) => {
                // Successful transfer -> token is single-use, stop serving.
                emit(&app, "completed", None);
                break;
            }
            Ok(false) => {
                // Bad token / benign disconnect — keep waiting.
            }
            Err(e) => {
                emit(&app, "error", Some(e.to_string()));
                // Keep the server up so the user can retry from mobile.
            }
        }
    }
}

/// Returns Ok(true) if a file transfer completed, Ok(false) if the peer failed
/// auth or hung up before authenticating.
async fn handle_connection(
    stream: tokio::net::TcpStream,
    token: &str,
    app: &AppHandle,
) -> AppResult<bool> {
    let mut ws = tokio_tungstenite::accept_async(stream)
        .await
        .map_err(|e| AppError::Other(format!("websocket handshake failed: {e}")))?;

    // First frame must be the pairing token.
    let auth = ws.next().await;
    let provided = match auth {
        Some(Ok(Message::Text(t))) => t,
        _ => return Ok(false), // no/invalid auth frame
    };
    if provided.trim() != token {
        let _ = ws.send(Message::Text("unauthorized".into())).await;
        let _ = ws.close(None).await;
        return Ok(false);
    }

    emit(app, "connected", None);

    // Prepare consistent copies of every source DB (blocking work off the async
    // thread so we don't stall the runtime).
    let files = tauri::async_runtime::spawn_blocking(snapshot::prepare_all)
        .await
        .map_err(|e| AppError::Other(format!("prepare task failed: {e}")))??;

    // Send the manifest first, then each file's bytes in order.
    let metas: Vec<FileMeta> = files
        .iter()
        .map(|f| FileMeta {
            id: f.id.clone(),
            name: f.name.clone(),
            size: f.size,
            sha256: f.sha256.clone(),
        })
        .collect();
    let manifest = Manifest::new(metas);
    let manifest_json = serde_json::to_string(&manifest)
        .map_err(|e| AppError::Other(format!("manifest serialize failed: {e}")))?;

    emit(app, "sending", None);
    ws.send(Message::Text(manifest_json))
        .await
        .map_err(|e| AppError::Other(format!("send manifest failed: {e}")))?;

    for file in files {
        ws.send(Message::Binary(file.bytes))
            .await
            .map_err(|e| AppError::Other(format!("send file failed: {e}")))?;
    }

    ws.close(None).await.ok();
    Ok(true)
}
