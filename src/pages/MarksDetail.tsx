import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getMarks } from "@/lib/api";
import { useAsync } from "@/hooks/useAsync";
import { groupMarks } from "@/lib/marks";
import { courseColor } from "@/lib/course-color";
import { AsyncBoundary } from "@/components/common/AsyncBoundary";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function MarksDetail() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const state = useAsync(async () => {
    const courses = groupMarks(await getMarks());
    return courses.find((c) => c.courseCode === code) ?? null;
  }, [code]);

  return (
    <>
      <PageHeader
        title={code ?? "Course"}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate("/marks")}>
            <ArrowLeft /> Back
          </Button>
        }
      />
      <AsyncBoundary state={state} isEmpty={(c) => c == null}>
        {(course) =>
          !course ? null : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Breakdown table */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>{course.courseName}</CardTitle>
                </CardHeader>
                <CardContent>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="pb-2 font-medium">Assessment</th>
                        <th className="pb-2 font-medium">Type</th>
                        <th className="pb-2 text-right font-medium">Score</th>
                        <th className="pb-2 text-right font-medium">Weight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {course.assessments.map((a, i) => (
                        <tr key={i} className="border-b border-border/50">
                          <td className="py-2">{a.title ?? "—"}</td>
                          <td className="py-2 text-muted-foreground">
                            {a.type ?? "—"}
                          </td>
                          <td className="py-2 text-right tabular-nums">
                            {a.obtained ?? "—"} / {a.total ?? "—"}
                          </td>
                          <td className="py-2 text-right tabular-nums text-muted-foreground">
                            {a.weightage != null ? `${a.weightage}%` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>

              {/* Insights */}
              <Card>
                <CardHeader>
                  <CardTitle>Insights</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">
                      Overall so far
                    </div>
                    <div className="text-2xl font-bold tabular-nums">
                      {course.overallPercentage.toFixed(1)}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {course.gradedWeight.toFixed(0)}% of the course graded.
                    </div>
                  </div>

                  {weakPoint(course.categories) && (
                    <p className="rounded-md bg-muted p-3 text-muted-foreground">
                      {weakPoint(course.categories)}
                    </p>
                  )}

                  {/* Weightage distribution — simple bars for now (donut later). */}
                  <div>
                    <div className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">
                      Category averages
                    </div>
                    <div className="space-y-2">
                      {course.categories.map((cat) => (
                        <div key={cat.type}>
                          <div className="mb-0.5 flex justify-between text-xs">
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
                                background: courseColor(course.courseCode),
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    onClick={() =>
                      navigate(`/gpa?course=${encodeURIComponent(course.courseCode)}`)
                    }
                  >
                    Predict remaining →
                  </Button>
                </CardContent>
              </Card>
            </div>
          )
        }
      </AsyncBoundary>
    </>
  );
}

// "Your quiz average is 72% but assignment average is 91%"
function weakPoint(
  categories: { type: string; percentage: number }[],
): string | null {
  if (categories.length < 2) return null;
  const sorted = [...categories].sort((a, b) => a.percentage - b.percentage);
  const weak = sorted[0];
  const strong = sorted[sorted.length - 1];
  if (strong.percentage - weak.percentage < 10) return null;
  return `Your ${weak.type.toLowerCase()} average is ${weak.percentage.toFixed(
    0,
  )}% but ${strong.type.toLowerCase()} average is ${strong.percentage.toFixed(
    0,
  )}% — focus there.`;
}
