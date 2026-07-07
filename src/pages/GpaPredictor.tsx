import { useMemo, useState } from "react";
import { getMarks } from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { groupMarks, type CourseMarks } from "@/lib/marks";
import { uniqueSemesters } from "@/lib/semester";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { FilterTabs } from "@/components/common/FilterTabs";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";

// Shell: shows each course's current standing and how much weight is still
// ungraded (the raw material the predictor works on). The interactive
// prediction (editable inputs, live grade, CGPA impact, reverse calc) is the
// next dedicated step.
export default function GpaPredictor() {
  const state = useAsync(async () => groupMarks(await getMarks()));

  return (
    <>
      <PageHeader
        title="GPA Predictor"
        subtitle="Current standing per course — live prediction is the next step."
      />
      <AsyncBoundary state={state} isEmpty={(c) => c.length === 0}>
        {(courses) => <GpaView courses={courses} />}
      </AsyncBoundary>
    </>
  );
}

function GpaView({ courses }: { courses: CourseMarks[] }) {
  const semesters = useMemo(() => uniqueSemesters(courses), [courses]);
  const [semester, setSemester] = useState(semesters[0] ?? "");
  const shown = courses.filter((c) => (c.semester ?? "") === semester);

  return (
    <div className="space-y-4">
      <FilterTabs
        options={semesters.map((s) => ({ value: s, label: s }))}
        value={semester}
        onChange={setSemester}
      />
      <div className="space-y-3">
        {shown.map((c) => (
          <Card key={c.courseCode}>
            <CardContent className="flex items-center justify-between pt-4">
              <div>
                <div className="font-semibold">{c.courseCode}</div>
                <div className="text-sm text-muted-foreground">
                  {c.courseName}
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold tabular-nums">
                  {c.overallPercentage.toFixed(1)}%
                </div>
                <div className="text-xs text-muted-foreground">
                  {(100 - c.gradedWeight).toFixed(0)}% still ungraded
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
