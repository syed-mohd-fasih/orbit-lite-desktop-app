import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  getAttendance,
  getAttendanceSessions,
  type Attendance as AttendanceRow,
  type AttendanceSession,
} from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const THRESHOLD = 75; // TODO: read from Settings

type Status = "Present" | "Absent" | "Late";
const STATUS_COLOR: Record<Status, string> = {
  Present: "var(--success)",
  Absent: "var(--danger)",
  Late: "var(--warning)",
};
// When multiple sessions share a day (All filter), the most severe wins.
const SEVERITY: Status[] = ["Absent", "Late", "Present"];

export default function Attendance() {
  const state = useAsync(async () => {
    const [summary, sessions] = await Promise.all([
      getAttendance(),
      getAttendanceSessions(),
    ]);
    return { summary, sessions };
  });

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle={`Warning threshold: ${THRESHOLD}%`}
      />
      <AsyncBoundary
        state={state}
        isEmpty={(d) => d.summary.length === 0 && d.sessions.length === 0}
      >
        {(d) => <AttendanceView {...d} />}
      </AsyncBoundary>
    </>
  );
}

function AttendanceView({
  summary,
  sessions,
}: {
  summary: AttendanceRow[];
  sessions: AttendanceSession[];
}) {
  const [course, setCourse] = useState<string>("all");

  // Month cursor starts at the most recent session (or today).
  const latest = sessions.reduce<string>(
    (max, s) => (s.date && s.date > max ? s.date : max),
    "",
  );
  const [cursor, setCursor] = useState(() =>
    latest ? new Date(latest) : new Date(),
  );

  const filtered = useMemo(
    () =>
      course === "all"
        ? sessions
        : sessions.filter((s) => s.courseCode === course),
    [sessions, course],
  );

  return (
    <div className="space-y-5">
      {/* Course filter tabs */}
      <div className="flex flex-wrap gap-2">
        <Tab active={course === "all"} onClick={() => setCourse("all")}>
          All
        </Tab>
        {summary.map((c) => (
          <Tab
            key={c.courseCode}
            active={course === c.courseCode}
            onClick={() => setCourse(c.courseCode ?? "all")}
          >
            {c.courseCode}
          </Tab>
        ))}
      </div>

      {/* Calendar hero */}
      <Card>
        <CardContent className="pt-5">
          <MonthGrid
            cursor={cursor}
            onPrev={() => setCursor(addMonths(cursor, -1))}
            onNext={() => setCursor(addMonths(cursor, 1))}
            sessions={filtered}
          />
        </CardContent>
      </Card>

      {/* Bottom stats bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {summary.map((c) => {
          const pct = c.percentage ?? 0;
          const below = pct < THRESHOLD;
          return (
            <Card key={c.courseCode}>
              <CardContent className="pt-4">
                <div className="text-sm font-medium">{c.courseCode}</div>
                <div
                  className="text-2xl font-bold tabular-nums"
                  style={{
                    color: below ? "var(--danger)" : "var(--success)",
                  }}
                >
                  {pct.toFixed(0)}%
                </div>
                <div className="text-xs text-muted-foreground">
                  {c.attended ?? 0}/{c.totalClasses ?? 0} classes
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Tab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1 text-sm font-medium transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground hover:bg-secondary",
      )}
    >
      {children}
    </button>
  );
}

function MonthGrid({
  cursor,
  onPrev,
  onNext,
  sessions,
}: {
  cursor: Date;
  onPrev: () => void;
  onNext: () => void;
  sessions: AttendanceSession[];
}) {
  // Map YYYY-MM-DD -> most severe status that day.
  const byDay = useMemo(() => {
    const m = new Map<string, Status>();
    for (const s of sessions) {
      if (!s.date || !s.status) continue;
      const day = s.date.slice(0, 10);
      const status = s.status as Status;
      const existing = m.get(day);
      if (!existing || SEVERITY.indexOf(status) < SEVERITY.indexOf(existing)) {
        m.set(day, status);
      }
    }
    return m;
  }, [sessions]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const monthLabel = cursor.toLocaleString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="font-semibold">{monthLabel}</div>
        <div className="flex gap-1">
          <button onClick={onPrev} className="rounded-md p-1 hover:bg-muted">
            <ChevronLeft className="size-4" />
          </button>
          <button onClick={onNext} className="rounded-md p-1 hover:bg-muted">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <div key={d} className="pb-1">
            {d}
          </div>
        ))}
        {cells.map((day, i) => {
          if (day == null) return <div key={i} />;
          const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(
            day,
          ).padStart(2, "0")}`;
          const status = byDay.get(key);
          return (
            <div
              key={i}
              title={status ? `${status} — ${key}` : undefined}
              className="flex aspect-square items-center justify-center rounded-md text-sm"
              style={
                status
                  ? { background: STATUS_COLOR[status], color: "white" }
                  : { background: "var(--muted)" }
              }
            >
              {day}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}
