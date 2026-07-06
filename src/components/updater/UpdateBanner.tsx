import { useState } from "react";
import { Download, X, Loader2 } from "lucide-react";
import { useUpdater } from "@/lib/updater-context";
import { Button } from "@/components/ui/button";

// Shown at the top of the app when a launch check found a newer version.
// Dismissible; the same update stays actionable from Settings.
export function UpdateBanner() {
  const { phase, available, progress, install } = useUpdater();
  const [dismissed, setDismissed] = useState(false);

  const downloading = phase === "downloading";
  if ((phase !== "available" && !downloading) || !available || dismissed) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 border-b border-border bg-primary/10 px-6 py-2 text-sm">
      <Download className="size-4 shrink-0 text-primary" />
      <span className="flex-1">
        {downloading ? (
          <ProgressLabel
            downloaded={progress?.downloaded ?? 0}
            total={progress?.total ?? null}
          />
        ) : (
          <>
            Version <strong>{available.version}</strong> is available.
          </>
        )}
      </span>
      <Button size="sm" onClick={install} disabled={downloading}>
        {downloading ? <Loader2 className="animate-spin" /> : <Download />}
        {downloading ? "Installing…" : "Update now"}
      </Button>
      {!downloading && (
        <button
          onClick={() => setDismissed(true)}
          className="rounded p-1 hover:bg-muted"
          aria-label="Dismiss"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

function ProgressLabel({
  downloaded,
  total,
}: {
  downloaded: number;
  total: number | null;
}) {
  const mb = (n: number) => (n / 1_048_576).toFixed(1);
  return total ? (
    <>
      Downloading… {mb(downloaded)} / {mb(total)} MB
    </>
  ) : (
    <>Downloading… {mb(downloaded)} MB</>
  );
}
