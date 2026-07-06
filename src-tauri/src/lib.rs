mod commands;
mod db;
mod error;
mod models;
mod sync;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        // Shared state for the LAN sync session (server handle + token).
        .manage(sync::SyncState::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_student,
            commands::get_profile,
            commands::get_registered_courses,
            commands::get_sync_meta,
            commands::get_marks,
            commands::get_attendance,
            commands::get_attendance_sessions,
            commands::get_transcript,
            sync::start_sync,
            sync::stop_sync,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
