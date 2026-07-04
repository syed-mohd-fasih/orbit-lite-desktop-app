import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { getTranscript, type TranscriptSemester } from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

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
          <div className="space-y-3">
            {/* SGPA/CGPA progression chart goes here in the charting pass. */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat
                label="Latest CGPA"
                value={
                  semesters[semesters.length - 1]?.cgpa?.toFixed(2) ?? "—"
                }
              />
              <Stat label="Semesters" value={String(semesters.length)} />
            </div>
            {semesters.map((s) => (
              <SemesterRow key={s.semester} semester={s} />
            ))}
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

function SemesterRow({ semester }: { semester: TranscriptSemester }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between p-4 text-left"
      >
        <div>
          <div className="font-semibold">{semester.semester}</div>
          <div className="text-sm text-muted-foreground">
            SGPA {semester.sgpa?.toFixed(2) ?? "—"} · CGPA{" "}
            {semester.cgpa?.toFixed(2) ?? "—"} ·{" "}
            {semester.creditsEarned ?? "—"} cr
          </div>
        </div>
        <ChevronDown
          className={cn(
            "size-5 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <CardContent className="pt-0">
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
      )}
    </Card>
  );
}
