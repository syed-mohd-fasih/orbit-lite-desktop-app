import {
  getProfile,
  getAttendance,
  getSyncMeta,
  type Attendance,
  type SyncMeta,
} from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TriangleAlert } from "lucide-react";

const THRESHOLD = 75;

// The digest. DB-backed pieces are live now (greeting, attendance warnings,
// sync status). Today's classes (Timetable) and deadlines/opportunities
// (Google APIs) land once those sources exist.
export default function Dashboard() {
  const state = useAsync(async () => {
    const [profile, attendance, sync] = await Promise.all([
      getProfile(),
      getAttendance(),
      getSyncMeta(),
    ]);
    return { profile, attendance, sync };
  });

  return (
    <AsyncBoundary state={state} isEmpty={() => false}>
      {({ profile, attendance, sync }) => (
        <>
          <PageHeader
            title={`${greeting()}, ${profile?.name?.split(" ")[0] ?? "there"}`}
            subtitle="Here's what needs your attention today."
            actions={<SyncChip sync={sync} />}
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <AttendanceWarnings attendance={attendance} />

            <Card>
              <CardHeader>
                <CardTitle>Today's classes</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Timetable import coming soon.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upcoming deadlines</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Connect Google Classroom to see deadlines.
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent opportunities</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Connect Gmail to see career emails.
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </AsyncBoundary>
  );
}

function AttendanceWarnings({ attendance }: { attendance: Attendance[] }) {
  const atRisk = attendance.filter((a) => (a.percentage ?? 100) < THRESHOLD);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Attendance warnings</CardTitle>
      </CardHeader>
      <CardContent>
        {atRisk.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            All courses above {THRESHOLD}%. 🎉
          </p>
        ) : (
          <ul className="space-y-2">
            {atRisk.map((a) => (
              <li
                key={a.courseCode}
                className="flex items-center justify-between text-sm"
              >
                <span className="flex items-center gap-2">
                  <TriangleAlert className="size-4 text-danger" />
                  {a.courseCode}
                </span>
                <span className="font-semibold text-danger tabular-nums">
                  {a.percentage?.toFixed(0)}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function SyncChip({ sync }: { sync: SyncMeta[] }) {
  const latest = sync.reduce((max, s) => Math.max(max, s.updatedAt), 0);
  const label = latest ? relativeTime(latest) : "never";
  return (
    <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
      Last synced: {label}
    </span>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function relativeTime(ms: number): string {
  const diff = Date.now() - ms;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.round(hrs / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
