import { getTranscript, type TranscriptSemester } from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";

export default function Transcript() {
  const state = useAsync(getTranscript);
  return (
    <>
      <PageHeader
        title="Transcript"
        subtitle="Semester-by-semester academic record."
      />
      <AsyncBoundary state={state} isEmpty={(s) => s.length === 0}>
        {(semesters) => (
          <div className="space-y-4">
            {/* SGPA/CGPA progression chart goes here in the charting pass. */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat
                label="Latest CGPA"
                value={semesters[semesters.length - 1]?.cgpa?.toFixed(2) ?? "—"}
              />
              <Stat label="Semesters" value={String(semesters.length)} />
            </div>

            {/* Semester cards, two per row on wide screens. */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {semesters.map((s) => (
                <SemesterCard key={s.semester} semester={s} />
              ))}
            </div>
          </div>
        )}
      </AsyncBoundary>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
        <div className="text-2xl font-bold tabular-nums">{value}</div>
      </CardContent>
    </Card>
  );
}

function SemesterCard({ semester }: { semester: TranscriptSemester }) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between border-b border-border p-4">
        <div className="font-semibold">{semester.semester}</div>
        <div className="text-right text-sm text-muted-foreground">
          <div>
            SGPA{" "}
            <span className="font-medium text-foreground tabular-nums">
              {semester.sgpa?.toFixed(2) ?? "—"}
            </span>
          </div>
          <div>
            CGPA{" "}
            <span className="font-medium text-foreground tabular-nums">
              {semester.cgpa?.toFixed(2) ?? "—"}
            </span>
          </div>
        </div>
      </div>
      <CardContent className="pt-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="pb-2 font-medium">Code</th>
              <th className="pb-2 font-medium">Course</th>
              <th className="pb-2 text-right font-medium">Cr</th>
              <th className="pb-2 text-right font-medium">Grade</th>
            </tr>
          </thead>
          <tbody>
            {semester.courses.map((c, i) => (
              <tr key={i} className="border-b border-border/50">
                <td className="py-2 font-medium">{c.code}</td>
                <td className="py-2 text-muted-foreground">{c.name}</td>
                <td className="py-2 text-right tabular-nums">
                  {c.creditHours ?? "—"}
                </td>
                <td className="py-2 text-right font-medium">{c.grade ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
