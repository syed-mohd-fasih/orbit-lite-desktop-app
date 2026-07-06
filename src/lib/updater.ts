// Frontend wrapper around Tauri's updater plugin. The plugin does the hard
// parts (fetch latest.json from GitHub, verify the signature against the baked-in
// public key, download, install); we expose a small, typed surface + progress.

import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";

export interface UpdateInfo {
  version: string;
  currentVersion: string;
  notes?: string;
  date?: string;
  // The plugin handle we reuse to download/install this exact update.
  handle: Update;
}

/** Returns update info if a newer signed release exists, else null. */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  const update = await check();
  if (!update) return null;
  return {
    version: update.version,
    currentVersion: update.currentVersion,
    notes: update.body ?? undefined,
    date: update.date ?? undefined,
    handle: update,
  };
}

export interface DownloadProgress {
  downloaded: number;
  total: number | null; // servers don't always send Content-Length
}

/**
 * Download + install the given update, reporting byte progress. On success the
 * app must relaunch to run the new version (Windows may relaunch automatically
 * after the installer, but we call it to be sure).
 */
export async function installUpdate(
  info: UpdateInfo,
  onProgress?: (p: DownloadProgress) => void,
): Promise<void> {
  let downloaded = 0;
  let total: number | null = null;

  await info.handle.downloadAndInstall((event) => {
    switch (event.event) {
      case "Started":
        total = event.data.contentLength ?? null;
        break;
      case "Progress":
        downloaded += event.data.chunkLength;
        onProgress?.({ downloaded, total });
        break;
      case "Finished":
        onProgress?.({ downloaded, total });
        break;
    }
  });

  await relaunch();
}
