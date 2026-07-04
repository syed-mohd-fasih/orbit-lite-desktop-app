//! Tauri commands = the API surface the React frontend calls via `invoke()`.

use crate::db;
use crate::error::AppResult;
use crate::models::{
    Attendance, AttendanceSession, Course, Mark, Profile, Student, SyncMeta, TranscriptCourse,
    TranscriptSemester,
};

/// The student record is a singleton (one student per DB) — may be absent before
/// the first sync, hence `Option`.
#[tauri::command]
pub fn get_student() -> AppResult<Option<Student>> {
    let conn = db::open()?;
    let student = conn
        .query_row(
            "SELECT rollNumber, degree, batch, campus, status FROM student LIMIT 1",
            [],
            |row| {
                Ok(Student {
                    roll_number: row.get(0)?,
                    degree: row.get(1)?,
                    batch: row.get(2)?,
                    campus: row.get(3)?,
                    status: row.get(4)?,
                })
            },
        )
        // `query_row` errors if there are zero rows; treat that as "no data yet".
        .ok();
    Ok(student)
}

#[tauri::command]
pub fn get_profile() -> AppResult<Option<Profile>> {
    let conn = db::open()?;
    let profile = conn
        .query_row(
            "SELECT name, email, dob, gender, bloodGroup, nationality FROM profile LIMIT 1",
            [],
            |row| {
                Ok(Profile {
                    name: row.get(0)?,
                    email: row.get(1)?,
                    dob: row.get(2)?,
                    gender: row.get(3)?,
                    blood_group: row.get(4)?,
                    nationality: row.get(5)?,
                })
            },
        )
        .ok();
    Ok(profile)
}

#[tauri::command]
pub fn get_registered_courses() -> AppResult<Vec<Course>> {
    let conn = db::open()?;
    let mut stmt = conn.prepare(
        "SELECT courseCode, courseName, section, creditHours, instructor \
         FROM registered_courses ORDER BY courseCode",
    )?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Course {
                course_code: row.get(0)?,
                course_name: row.get(1)?,
                section: row.get(2)?,
                credit_hours: row.get(3)?,
                instructor: row.get(4)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    Ok(rows)
}

/// Everything the sync-status chips need: what synced, and when.
#[tauri::command]
pub fn get_sync_meta() -> AppResult<Vec<SyncMeta>> {
    let conn = db::open()?;
    let mut stmt =
        conn.prepare("SELECT dataType, scope, updatedAt FROM sync_meta ORDER BY dataType, scope")?;
    let rows = stmt
        .query_map([], |row| {
            Ok(SyncMeta {
                data_type: row.get(0)?,
                scope: row.get(1)?,
                updated_at: row.get(2)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    Ok(rows)
}

/// All assessment rows across courses. The UI groups them by course.
#[tauri::command]
pub fn get_marks() -> AppResult<Vec<Mark>> {
    let conn = db::open()?;
    let mut stmt = conn.prepare(
        "SELECT courseCode, courseName, section, semester, type, title, obtained, total, weightage \
         FROM marks ORDER BY courseCode",
    )?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Mark {
                course_code: row.get(0)?,
                course_name: row.get(1)?,
                section: row.get(2)?,
                semester: row.get(3)?,
                r#type: row.get(4)?,
                title: row.get(5)?,
                obtained: row.get(6)?,
                total: row.get(7)?,
                weightage: row.get(8)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    Ok(rows)
}

/// Per-course attendance summaries (all semesters).
#[tauri::command]
pub fn get_attendance() -> AppResult<Vec<Attendance>> {
    let conn = db::open()?;
    let mut stmt = conn.prepare(
        "SELECT courseCode, courseName, section, semester, percentage, totalClasses, \
         attended, absences, lates FROM attendance ORDER BY courseCode",
    )?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Attendance {
                course_code: row.get(0)?,
                course_name: row.get(1)?,
                section: row.get(2)?,
                semester: row.get(3)?,
                percentage: row.get(4)?,
                total_classes: row.get(5)?,
                attended: row.get(6)?,
                absences: row.get(7)?,
                lates: row.get(8)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    Ok(rows)
}

/// Dated class sessions — the coloured calendar cells.
#[tauri::command]
pub fn get_attendance_sessions() -> AppResult<Vec<AttendanceSession>> {
    let conn = db::open()?;
    let mut stmt = conn.prepare(
        "SELECT courseCode, semester, date, status FROM attendance_session ORDER BY date",
    )?;
    let rows = stmt
        .query_map([], |row| {
            Ok(AttendanceSession {
                course_code: row.get(0)?,
                semester: row.get(1)?,
                date: row.get(2)?,
                status: row.get(3)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    Ok(rows)
}

/// Transcript as a nested structure: each semester with its courses. We run two
/// queries and stitch children into parents in Rust, so the frontend receives
/// exactly the accordion shape it renders.
#[tauri::command]
pub fn get_transcript() -> AppResult<Vec<TranscriptSemester>> {
    let conn = db::open()?;

    let mut sem_stmt = conn.prepare(
        "SELECT semester, creditsAttempted, creditsEarned, sgpa, cgpa \
         FROM transcript_semester ORDER BY semester",
    )?;
    let mut semesters: Vec<TranscriptSemester> = sem_stmt
        .query_map([], |row| {
            Ok(TranscriptSemester {
                semester: row.get(0)?,
                credits_attempted: row.get(1)?,
                credits_earned: row.get(2)?,
                sgpa: row.get(3)?,
                cgpa: row.get(4)?,
                courses: Vec::new(),
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;

    let mut course_stmt = conn.prepare(
        "SELECT semester, code, name, section, creditHours, grade, gradePoints, type \
         FROM transcript_course ORDER BY semester",
    )?;
    let courses = course_stmt
        .query_map([], |row| {
            let semester: String = row.get(0)?;
            Ok((
                semester,
                TranscriptCourse {
                    code: row.get(1)?,
                    name: row.get(2)?,
                    section: row.get(3)?,
                    credit_hours: row.get(4)?,
                    grade: row.get(5)?,
                    grade_points: row.get(6)?,
                    r#type: row.get(7)?,
                },
            ))
        })?
        .collect::<Result<Vec<_>, _>>()?;

    // Attach each course to its semester bucket.
    for (semester, course) in courses {
        if let Some(s) = semesters.iter_mut().find(|s| s.semester == semester) {
            s.courses.push(course);
        }
    }

    Ok(semesters)
}
