import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMarks } from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { groupMarks, healthOf, HEALTH_COLOR, type CourseMarks } from "@/lib/marks";
import { courseColor } from "@/lib/course-color";
import { uniqueSemesters } from "@/lib/semester";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { FilterTabs } from "@/components/common/FilterTabs";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";

export default function Marks() {
  const state = useAsync(async () => groupMarks(await getMarks()));

  return (
    <>
      <PageHeader
        title="Marks"
        subtitle="Your performance so far, by course."
      />
      <AsyncBoundary state={state} isEmpty={(c) => c.length === 0}>
        {(courses) => <MarksView courses={courses} />}
      </AsyncBoundary>
    </>
  );
}

function MarksView({ courses }: { courses: CourseMarks[] }) {
  const navigate = useNavigate();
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((c) => (
          <CourseCard
            key={c.courseCode}
            course={c}
            onClick={() => navigate(`/marks/${encodeURIComponent(c.courseCode)}`)}
          />
        ))}
      </div>
    </div>
  );
}

function CourseCard({
  course,
  onClick,
}: {
  course: CourseMarks;
  onClick: () => void;
}) {
  const health = healthOf(course.overallPercentage);
  const accent = courseColor(course.courseCode);

  return (
    <Card
      onClick={onClick}
      className="cursor-pointer transition-shadow hover:shadow-md"
    >
      <div className="h-1.5 rounded-t-lg" style={{ background: accent }} />
      <CardContent className="pt-4">
        <div className="mb-1 flex items-start justify-between gap-2">
          <div>
            <div className="font-semibold">{course.courseCode}</div>
            <div className="line-clamp-1 text-sm text-muted-foreground">
              {course.courseName}
            </div>
          </div>
          <div
            className="rounded-full px-2 py-0.5 text-lg font-bold tabular-nums"
            style={{ color: HEALTH_COLOR[health] }}
          >
            {course.overallPercentage.toFixed(0)}%
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {course.categories.map((cat) => (
            <div key={cat.type}>
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>{cat.type}</span>
                <span className="tabular-nums">
                  {cat.percentage.toFixed(0)}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(cat.percentage, 100)}%`,
                    background: accent,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
