import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { SyncToMobile } from "@/components/sync/SyncToMobile";
import { UpdatesCard } from "@/components/updater/UpdatesCard";

// Only the Appearance section is fully live (pure client state). Sync,
// Notifications, Connected Accounts and Data need Tauri store / OAuth / plugins
// and land in later steps.
export default function Settings() {
  const { theme, setTheme } = useTheme();
  const themes: Theme[] = ["light", "dark", "system"];

  return (
    <>
      <PageHeader title="Settings" />
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-2 text-sm text-muted-foreground">Theme</div>
            <div className="inline-flex rounded-md border border-border p-1">
              {themes.map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={cn(
                    "rounded px-3 py-1 text-sm capitalize transition-colors",
                    theme === t
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <SyncToMobile />

        <UpdatesCard />

        <Card>
          <CardHeader>
            <CardTitle>Notifications &amp; Accounts</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Thresholds, reminders and connected accounts coming in later steps.
          </CardContent>
        </Card>
      </div>
    </>
  );
}
