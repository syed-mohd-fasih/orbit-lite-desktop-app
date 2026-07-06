import { RefreshCw, Download, CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import { useUpdater } from "@/lib/updater-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Settings > About & Updates: current version + manual check + install.
export function UpdatesCard() {
  const { currentVersion, phase, available, progress, error, check, install } =
    useUpdater();

  return (
    <Card>
      <CardHeader>
        <CardTitle>About &amp; Updates</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm">
            <div className="font-medium">Orbit Lite</div>
            <div className="text-muted-foreground">
              Version {currentVersion || "…"}
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => check(false)}
            disabled={phase === "checking" || phase === "downloading"}
          >
            {phase === "checking" ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCw />
            )}
            Check for updates
          </Button>
        </div>

        {phase === "uptodate" && (
          <Status icon={<CheckCircle2 className="size-4 text-success" />}>
            You're on the latest version.
          </Status>
        )}

        {phase === "available" && available && (
          <div className="rounded-md border border-border p-3">
            <div className="mb-1 text-sm font-medium">
              Version {available.version} available
            </div>
            {available.notes && (
              <p className="mb-3 whitespace-pre-line text-xs text-muted-foreground">
                {available.notes}
              </p>
            )}
            <Button size="sm" onClick={install}>
              <Download /> Download &amp; install
            </Button>
          </div>
        )}

        {phase === "downloading" && (
          <div className="space-y-1">
            <Status icon={<Loader2 className="size-4 animate-spin text-primary" />}>
              Installing update…
            </Status>
            <ProgressBar
              downloaded={progress?.downloaded ?? 0}
              total={progress?.total ?? null}
            />
          </div>
        )}

        {phase === "error" && (
          <Status icon={<TriangleAlert className="size-4 text-danger" />}>
            {error ?? "Update failed."}
          </Status>
        )}
      </CardContent>
    </Card>
  );
}

function Status({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      {icon}
      <span>{children}</span>
    </div>
  );
}

function ProgressBar({
  downloaded,
  total,
}: {
  downloaded: number;
  total: number | null;
}) {
  const pct = total ? Math.min((downloaded / total) * 100, 100) : null;
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-primary transition-[width]"
        style={{ width: pct != null ? `${pct}%` : "100%" }}
      />
    </div>
  );
}
