// Typed wrappers over Tauri commands. Components import from here and never
// touch `invoke` directly

import { invoke } from "@tauri-apps/api/core";

export interface Student {
	rollNumber: string | null;
	degree: string | null;
	batch: string | null;
	campus: string | null;
	status: string | null;
}

export interface Profile {
	name: string | null;
	email: string | null;
	dob: string | null;
	gender: string | null;
	bloodGroup: string | null;
	nationality: string | null;
}

export interface Course {
	courseCode: string | null;
	courseName: string | null;
	section: string | null;
	creditHours: number | null;
	instructor: string | null;
}

export interface SyncMeta {
	dataType: string;
	scope: string;
	updatedAt: number; // unix epoch ms
}

export interface Mark {
	courseCode: string | null;
	courseName: string | null;
	section: string | null;
	semester: string | null;
	type: string | null;
	title: string | null;
	obtained: number | null;
	total: number | null;
	weightage: number | null;
}

export interface Attendance {
	courseCode: string | null;
	courseName: string | null;
	section: string | null;
	semester: string | null;
	percentage: number | null;
	totalClasses: number | null;
	attended: number | null;
	absences: number | null;
	lates: number | null;
}

export interface AttendanceSession {
	courseCode: string | null;
	semester: string | null;
	date: string | null;
	status: string | null; // Present / Absent / Late
}

export interface TranscriptCourse {
	code: string | null;
	name: string | null;
	section: string | null;
	creditHours: number | null;
	grade: string | null;
	gradePoints: number | null;
	type: string | null;
}

export interface TranscriptSemester {
	semester: string;
	creditsAttempted: number | null;
	creditsEarned: number | null;
	sgpa: number | null;
	cgpa: number | null;
	courses: TranscriptCourse[];
}

export const getStudent = () => invoke<Student | null>("get_student");
export const getProfile = () => invoke<Profile | null>("get_profile");
export const getRegisteredCourses = () => invoke<Course[]>("get_registered_courses");
export const getSyncMeta = () => invoke<SyncMeta[]>("get_sync_meta");
export const getMarks = () => invoke<Mark[]>("get_marks");
export const getAttendance = () => invoke<Attendance[]>("get_attendance");
export const getAttendanceSessions = () =>
	invoke<AttendanceSession[]>("get_attendance_sessions");
export const getTranscript = () => invoke<TranscriptSemester[]>("get_transcript");
