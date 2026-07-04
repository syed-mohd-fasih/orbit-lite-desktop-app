//! App-wide error type.

use serde::{Serialize, Serializer};

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("could not locate the home directory")]
    NoHomeDir,

    #[error("database not found at {0} — open your university portal so the extension can sync")]
    DbMissing(String),

    #[error("database error: {0}")]
    Sqlite(#[from] rusqlite::Error),
}

// Serialize as the Display string. The frontend just needs the message.
impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}

pub type AppResult<T> = Result<T, AppError>;
