//! Typed shapes for rows we read out of the database.

use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Student {
    pub roll_number: Option<String>,
    pub degree: Option<String>,
    pub batch: Option<String>,
    pub campus: Option<String>,
    pub status: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub name: Option<String>,
    pub email: Option<String>,
    pub dob: Option<String>,
    pub gender: Option<String>,
    pub blood_group: Option<String>,
    pub nationality: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Course {
    pub course_code: Option<String>,
    pub course_name: Option<String>,
    pub section: Option<String>,
    pub credit_hours: Option<f64>,
    pub instructor: Option<String>,
}

/// One diff-bookkeeping row: "dataType X (scope Y) last written at updatedAt".
/// Drives the "Last synced …" chips across the app.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncMeta {
    pub data_type: String,
    pub scope: String,
    /// Unix epoch milliseconds (better-sqlite3 stored Date.now()).
    pub updated_at: i64,
}

/// One assessment (quiz/assignment/mid/etc). The extension flattens each
/// course's nested assessments into one row per assessment.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Mark {
    pub course_code: Option<String>,
    pub course_name: Option<String>,
    pub section: Option<String>,
    pub semester: Option<String>,
    pub r#type: Option<String>, // r#type: `type` is a Rust keyword
    pub title: Option<String>,
    pub obtained: Option<f64>,
    pub total: Option<f64>,
    pub weightage: Option<f64>,
}

/// Per-course attendance summary for one semester.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Attendance {
    pub course_code: Option<String>,
    pub course_name: Option<String>,
    pub section: Option<String>,
    pub semester: Option<String>,
    pub percentage: Option<f64>,
    pub total_classes: Option<i64>,
    pub attended: Option<i64>,
    pub absences: Option<i64>,
    pub lates: Option<i64>,
}

/// A single dated class session with its status (the calendar cells).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AttendanceSession {
    pub course_code: Option<String>,
    pub semester: Option<String>,
    pub date: Option<String>,
    pub status: Option<String>, // Present / Absent / Late
}

/// One transcript semester with its nested courses.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TranscriptSemester {
    pub semester: String,
    pub credits_attempted: Option<f64>,
    pub credits_earned: Option<f64>,
    pub sgpa: Option<f64>,
    pub cgpa: Option<f64>,
    pub courses: Vec<TranscriptCourse>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TranscriptCourse {
    pub code: Option<String>,
    pub name: Option<String>,
    pub section: Option<String>,
    pub credit_hours: Option<f64>,
    pub grade: Option<String>,
    pub grade_points: Option<f64>,
    pub r#type: Option<String>,
}
