import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export interface SyncSession {
	ip: string;
	port: number;
	token: string;
	uri: string;
	qrSvg: string;
}

export type SyncPhase = "waiting" | "connected" | "sending" | "completed" | "error";

export interface SyncStatus {
	phase: SyncPhase;
	message: string | null;
}

export const startSync = () => invoke<SyncSession>("start_sync");
export const stopSync = () => invoke<void>("stop_sync");

export function onSyncStatus(cb: (s: SyncStatus) => void): Promise<UnlistenFn> {
	return listen<SyncStatus>("sync://status", (e) => cb(e.payload));
}
