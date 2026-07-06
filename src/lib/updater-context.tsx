import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getVersion } from "@tauri-apps/api/app";
import {
  checkForUpdate,
  installUpdate,
  type UpdateInfo,
  type DownloadProgress,
} from "@/lib/updater";

type Phase =
  | "idle"
  | "checking"
  | "uptodate"
  | "available"
  | "downloading"
  | "error";

interface UpdaterValue {
  currentVersion: string;
  phase: Phase;
  available: UpdateInfo | null;
  progress: DownloadProgress | null;
  error: string | null;
  check: (silent?: boolean) => Promise<void>;
  install: () => Promise<void>;
}

const UpdaterContext = createContext<UpdaterValue | null>(null);

// One updater state for the whole app: a silent check runs on launch, and both
// the launch banner and the Settings card read/drive this same state.
export function UpdaterProvider({ children }: { children: React.ReactNode }) {
  const [currentVersion, setCurrentVersion] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [available, setAvailable] = useState<UpdateInfo | null>(null);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(async (silent = false) => {
    if (!silent) setPhase("checking");
    setError(null);
    try {
      const info = await checkForUpdate();
      if (info) {
        setAvailable(info);
        setPhase("available");
      } else {
        setAvailable(null);
        // A silent no-op check shouldn't flip the UI to "up to date".
        setPhase((p) => (silent ? p : "uptodate"));
      }
    } catch (e) {
      setError(String(e));
      if (!silent) setPhase("error");
    }
  }, []);

  const install = useCallback(async () => {
    if (!available) return;
    setPhase("downloading");
    setError(null);
    try {
      await installUpdate(available, setProgress);
      // On success the app relaunches; nothing after this runs.
    } catch (e) {
      setError(String(e));
      setPhase("error");
    }
  }, [available]);

  // Fetch the running version, then do one silent check on launch.
  useEffect(() => {
    getVersion().then(setCurrentVersion).catch(() => {});
    check(true);
  }, [check]);

  return (
    <UpdaterContext.Provider
      value={{ currentVersion, phase, available, progress, error, check, install }}
    >
      {children}
    </UpdaterContext.Provider>
  );
}

export function useUpdater() {
  const ctx = useContext(UpdaterContext);
  if (!ctx) throw new Error("useUpdater must be used within UpdaterProvider");
  return ctx;
}
