//! Building the payload we stream to mobile: a consistent copy of each source
//! database, plus its size and hash.
//!
//! The extension writes in WAL mode, so the
//! newest rows live in `orbit.sqlite-wal`, not the main file. SQLite's online
//! backup API reads a transactionally-consistent image (WAL folded in) into a
//! fresh standalone file, safely, while the writer keeps working.
//!
//! FLEXIBILITY: `sources()` returns the list of databases to sync. For now it's
//! just the extension DB; adding the future second DB is one more entry here —
//! the manifest and streaming loop handle N files automatically.

use crate::db;
use crate::error::{AppError, AppResult};
use rusqlite::{backup::Backup, Connection, ErrorCode, OpenFlags};
use sha2::{Digest, Sha256};
use std::path::PathBuf;
use std::time::Duration;

/// One database to include in a sync. `id` is the stable key the mobile side
/// uses to route the file; `name` is the on-disk filename it should adopt.
pub struct SyncSource {
    pub id: &'static str,
    pub name: &'static str,
    pub path: PathBuf,
}

/// The databases this desktop exposes to mobile. Extend this when the second DB
/// arrives — nothing else in the sync path needs to change.
pub fn sources() -> AppResult<Vec<SyncSource>> {
    Ok(vec![SyncSource {
        id: "extension",
        name: "orbit.sqlite",
        path: db::db_path()?,
    }])
}

/// A ready-to-send file: metadata + the actual bytes.
pub struct PreparedFile {
    pub id: String,
    pub name: String,
    pub size: u64,
    pub sha256: String,
    pub bytes: Vec<u8>,
}

/// Take a WAL-consistent copy of one source into a temp file and read it back.
/// The temp file auto-deletes when `tmp` drops at the end of this function.
fn prepare_one(source: &SyncSource) -> AppResult<PreparedFile> {
    let tmp = tempfile::Builder::new()
        .prefix("orbit-sync-")
        .suffix(".sqlite")
        .tempfile()?; // io::Error -> AppError::Io

    // Guard: refuse to sync while the extension is actively writing (see
    // `ensure_not_writing`). This is a fast, non-blocking probe.
    ensure_not_writing(&source.path)?;

    // Open the source READ-ONLY. SQLite's online backup from a read-only handle
    // reads a transactionally-consistent image (WAL folded in) even if a writer
    // appears mid-copy — mobile can never observe a half-written database.
    let src = Connection::open_with_flags(
        &source.path,
        OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
    )?;
    let mut dst = Connection::open(tmp.path())?;
    {
        let backup = Backup::new(&src, &mut dst)?;
        // Copy all pages in one step; no pause needed for a small local DB.
        backup.run_to_completion(100, Duration::from_millis(0), None)?;
    }
    // Ensure the destination is fully flushed before we read its bytes.
    drop(dst);

    let bytes = std::fs::read(tmp.path())
        .map_err(|e| rusqlite::Error::ToSqlConversionFailure(Box::new(e)))?;

    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    let sha256 = hex(&hasher.finalize());

    Ok(PreparedFile {
        id: source.id.to_string(),
        name: source.name.to_string(),
        size: bytes.len() as u64,
        sha256,
        bytes,
    })
}

/// Prepare every configured source for transfer.
pub fn prepare_all() -> AppResult<Vec<PreparedFile>> {
    sources()?.iter().map(prepare_one).collect()
}

/// Refuse to sync while the extension is actively writing.
///
/// We probe by trying to grab SQLite's write lock (`BEGIN IMMEDIATE`) on a
/// throwaway connection with a zero busy-timeout. But that open/lock can, on
/// Windows, block when another process is attached to the WAL — so we run the
/// probe on a separate thread and cap it with a timeout. If the probe can't
/// finish in time, we assume the DB is busy and fail safe. We never hang.
fn ensure_not_writing(path: &std::path::Path) -> AppResult<()> {
    use std::sync::mpsc;
    use std::thread;

    let path = path.to_owned();
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || {
        let _ = tx.send(probe_writer(&path));
    });

    match rx.recv_timeout(Duration::from_millis(750)) {
        // Acquired the write lock instantly -> no writer active.
        Ok(Ok(())) => Ok(()),
        // Explicit busy -> extension is writing.
        Ok(Err(e)) if is_busy(&e) => Err(busy_error()),
        // Some other probe error: the read-only backup is safe regardless, so
        // don't block the sync on it.
        Ok(Err(_)) => Ok(()),
        // Probe blocked past the timeout -> treat as busy, fail safe.
        Err(_) => Err(busy_error()),
    }
}

/// Try to take and immediately release the write lock. Ok(()) means "got it,
/// nobody's writing". Err means busy or some other SQLite failure.
fn probe_writer(path: &std::path::Path) -> Result<(), rusqlite::Error> {
    let conn = Connection::open(path)?;
    conn.busy_timeout(Duration::from_millis(0))?;
    conn.execute_batch("BEGIN IMMEDIATE")?;
    let _ = conn.execute_batch("ROLLBACK");
    Ok(())
}

fn busy_error() -> AppError {
    AppError::Other("The extension is currently syncing. Wait a moment and try again.".into())
}

/// True if a rusqlite error is a "database is busy/locked" condition — i.e. the
/// extension currently holds the write lock.
fn is_busy(err: &rusqlite::Error) -> bool {
    matches!(
        err,
        rusqlite::Error::SqliteFailure(e, _)
            if e.code == ErrorCode::DatabaseBusy || e.code == ErrorCode::DatabaseLocked
    )
}

fn hex(bytes: &[u8]) -> String {
    let mut s = String::with_capacity(bytes.len() * 2);
    for b in bytes {
        s.push_str(&format!("{:02x}", b));
    }
    s
}

#[cfg(test)]
mod tests {
    use super::*;

    // Exercises the whole data path against the real extension DB: source
    // registry -> write-lock guard -> online backup -> hash. Skips gracefully if
    // the DB isn't present (e.g. CI without a synced portal).
    #[test]
    fn prepares_real_db_as_valid_sqlite() {
        let Ok(srcs) = sources() else { return };
        if !srcs[0].path.exists() {
            eprintln!("skipping: no extension DB on this machine");
            return;
        }

        let files = prepare_all().expect("prepare_all should succeed");
        assert_eq!(files.len(), 1, "one source configured today");

        let f = &files[0];
        assert_eq!(f.id, "extension");
        assert!(f.size > 0, "copy should be non-empty");
        assert_eq!(f.sha256.len(), 64, "sha256 is 64 hex chars");
        // Every SQLite file begins with this 16-byte magic header.
        assert!(
            f.bytes.starts_with(b"SQLite format 3\0"),
            "backup copy must be a real SQLite file"
        );
    }
}
