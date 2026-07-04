//! Read-only access to the extension-owned SQLite database.

use crate::error::{AppError, AppResult};
use rusqlite::{Connection, OpenFlags};
use std::path::PathBuf;

/// Absolute path to the extension's database: `~/.orbit-lite/orbit.sqlite`.
pub fn db_path() -> AppResult<PathBuf> {
    let home = dirs::home_dir().ok_or(AppError::NoHomeDir)?;
    Ok(home.join(".orbit-lite").join("orbit.sqlite"))
}

/// Open a fresh read-only connection.
pub fn open() -> AppResult<Connection> {
    let path = db_path()?;
    if !path.exists() {
        return Err(AppError::DbMissing(path.display().to_string()));
    }

    let conn = Connection::open_with_flags(
        &path,
        OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
    )?;

    // Defense in depth: even if some code path tried to write, refuse it.
    conn.execute_batch("PRAGMA query_only = ON;")?;

    Ok(conn)
}
