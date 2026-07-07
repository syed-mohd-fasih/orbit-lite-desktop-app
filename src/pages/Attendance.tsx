import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  getAttendance,
  getAttendanceSessions,
  type Attendance as AttendanceRow,
  type AttendanceSession,
} from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { uniqueSemesters } from "@/lib/semester";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { FilterTabs } from "@/components/common/FilterTabs";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";

const THRESHOLD = 75; // TODO: read from Settings

type Status = "present" | "absent" | "late";
const STATUS_COLOR: Record<Status, string> = {
  present: "var(--success)",
  absent: "var(--danger)",
  late: "var(--warning)",
};
// When multiple sessions share a day, the most severe wins.
const SEVERITY: Status[] = ["absent", "late", "present"];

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
      <PageHeader title="Attendance" subtitle={`Warning threshold: ${THRESHOLD}%`} />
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
  const semesters = useMemo(() => uniqueSemesters(summary), [summary]);
  const [semester, setSemester] = useState(semesters[0] ?? "");

  // Narrow both datasets to the selected semester.
  const semSummary = useMemo(
    () => summary.filter((s) => (s.semester ?? "") === semester),
    [summary, semester],
  );
  const semSessions = useMemo(
    () => sessions.filter((s) => (s.semester ?? "") === semester),
    [sessions, semester],
  );

  // Course filter is scoped to the semester; reset it when the semester changes.
  const [course, setCourse] = useState<string>("all");
  useEffect(() => setCourse("all"), [semester]);

  const filtered = useMemo(
    () =>
      course === "all"
        ? semSessions
        : semSessions.filter((s) => s.courseCode === course),
    [semSessions, course],
  );

  // Jump the calendar to the latest session of the selected semester.
  const latest = useMemo(
    () => semSessions.reduce((max, s) => (s.date && s.date > max ? s.date : max), ""),
    [semSessions],
  );
  const [cursor, setCursor] = useState(() => (latest ? new Date(latest) : new Date()));
  useEffect(() => setCursor(latest ? new Date(latest) : new Date()), [latest]);

  const courseOptions = [
    { value: "all", label: "All" },
    ...semSummary.map((c) => ({
      value: c.courseCode ?? "all",
      label: c.courseCode ?? "—",
    })),
  ];

  return (
    <div className="space-y-5">
      <FilterTabs
        options={semesters.map((s) => ({ value: s, label: s }))}
        value={semester}
        onChange={setSemester}
      />

      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Left: per-course stats for this semester */}
        <div className="flex shrink-0 flex-col gap-3 lg:w-56">
          {semSummary.map((c) => {
            const pct = c.percentage ?? 0;
            const below = pct < THRESHOLD;
            return (
              <Card key={c.courseCode}>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium">{c.courseCode}</div>
                    <div
                      className="text-xl font-bold tabular-nums"
                      style={{ color: below ? "var(--danger)" : "var(--success)" }}
                    >
                      {pct.toFixed(0)}%
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {c.attended ?? 0}/{c.totalClasses ?? 0} classes
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Right: course tabs + (shrunk) calendar */}
        <div className="min-w-0 flex-1 space-y-3">
          <FilterTabs options={courseOptions} value={course} onChange={setCourse} />
          <Card>
            <CardContent className="pt-5">
              <div className="mx-auto max-w-sm">
                <MonthGrid
                  cursor={cursor}
                  onPrev={() => setCursor(addMonths(cursor, -1))}
                  onNext={() => setCursor(addMonths(cursor, 1))}
                  sessions={filtered}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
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
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm font-semibold">{monthLabel}</div>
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
              className="flex aspect-square items-center justify-center rounded-md text-xs"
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
