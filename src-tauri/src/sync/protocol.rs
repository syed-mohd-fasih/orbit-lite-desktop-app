//! Wire protocol for LAN sync.
//!
//! Handshake:
//!   1. Mobile connects to  ws://<ip>:<port>/
//!   2. Mobile sends ONE text frame: the pairing token (from the QR).
//!   3. Desktop validates it. On match, desktop sends a `manifest` text frame,
//!      then one binary frame per file in manifest order.
//!   4. Desktop closes; the pairing token is single-use (server stops on success).
//!
//! The token stops a random device on the same Wi-Fi from pulling your data.
//! LAN transfer is unencrypted — acceptable for a one-shot local copy, and
//! called out in the UI.

use rand::Rng;
use serde::Serialize;

pub const PROTOCOL_VERSION: u32 = 1;

/// 32 hex chars of randomness — enough that guessing within a sync window is infeasible.
pub fn new_token() -> String {
    let mut rng = rand::thread_rng();
    (0..32)
        .map(|_| format!("{:x}", rng.gen_range(0..16)))
        .collect()
}

/// Per-file entry in the manifest. `id`/`name` come from the SyncSource.
#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct FileMeta {
    pub id: String,
    pub name: String,
    pub size: u64,
    pub sha256: String,
}

/// The single text frame describing what's about to be streamed.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Manifest {
    #[serde(rename = "type")]
    pub kind: &'static str, // always "manifest"
    pub protocol: u32,
    pub generated_at: i64, // unix ms
    pub files: Vec<FileMeta>,
}

impl Manifest {
    pub fn new(files: Vec<FileMeta>) -> Self {
        Manifest {
            kind: "manifest",
            protocol: PROTOCOL_VERSION,
            generated_at: now_ms(),
            files,
        }
    }
}

/// What the QR encodes. Mobile parses this to know where to connect and how to
/// authenticate. A compact custom URI keeps the QR low-density.
///   orbit-sync://<ip>:<port>/<token>
pub fn pairing_uri(ip: &str, port: u16, token: &str) -> String {
    format!("orbit-sync://{ip}:{port}/{token}")
}

/// Render the pairing URI as an SVG string the frontend drops straight into the
/// DOM. Done in Rust so the QR and the token that seeds it never diverge.
pub fn qr_svg(data: &str) -> Result<String, qrcode::types::QrError> {
    use qrcode::render::svg;
    use qrcode::QrCode;

    let code = QrCode::new(data.as_bytes())?;
    let image = code
        .render::<svg::Color>()
        .min_dimensions(220, 220)
        .quiet_zone(true)
        .dark_color(svg::Color("#4f46e5"))
        .light_color(svg::Color("#ffffff"))
        .build();
    Ok(image)
}

fn now_ms() -> i64 {
    use std::time::{SystemTime, UNIX_EPOCH};
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tokens_are_32_hex_and_unique() {
        let a = new_token();
        let b = new_token();
        assert_eq!(a.len(), 32);
        assert!(a.chars().all(|c| c.is_ascii_hexdigit()));
        assert_ne!(a, b);
    }

    #[test]
    fn pairing_uri_format() {
        assert_eq!(
            pairing_uri("192.168.1.5", 9000, "abc"),
            "orbit-sync://192.168.1.5:9000/abc"
        );
    }

    #[test]
    fn qr_renders_svg() {
        let svg = qr_svg("orbit-sync://192.168.1.5:9000/abc").unwrap();
        assert!(svg.contains("<svg"));
    }

    #[test]
    fn manifest_serializes_with_type_tag() {
        let m = Manifest::new(vec![FileMeta {
            id: "extension".into(),
            name: "orbit.sqlite".into(),
            size: 10,
            sha256: "deadbeef".into(),
        }]);
        let json = serde_json::to_string(&m).unwrap();
        assert!(json.contains("\"type\":\"manifest\""));
        assert!(json.contains("\"protocol\":1"));
    }
}
