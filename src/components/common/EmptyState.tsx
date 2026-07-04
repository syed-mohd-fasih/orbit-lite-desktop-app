import { openUrl } from "@tauri-apps/plugin-opener";
import { Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";

// The brand-spec first-run state. Any screen that depends on synced data shows
// this when the relevant table is empty. The button opens the portal in the
// user's real browser (Tauri's opener plugin), so the extension can sync.
const PORTAL_URL = "https://portal.example.edu"; // TODO: real portal URL

interface EmptyStateProps {
  message?: string;
  icon?: React.ReactNode;
  showPortalButton?: boolean;
}

export function EmptyState({
  message = "No data yet. Open your university portal and the extension will sync automatically.",
  icon,
  showPortalButton = true,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-16 text-center">
      <div className="mb-4 text-muted-foreground">
        {icon ?? <Inbox className="size-10" strokeWidth={1.5} />}
      </div>
      <p className="mb-5 max-w-sm text-sm text-muted-foreground">{message}</p>
      {showPortalButton && (
        <Button onClick={() => openUrl(PORTAL_URL)}>Open Portal →</Button>
      )}
    </div>
  );
}
