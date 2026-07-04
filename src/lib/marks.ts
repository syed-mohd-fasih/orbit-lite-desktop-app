import type { Mark } from "@/lib/api";

export interface CategoryStat {
  type: string; // "Quiz", "Assignment", ...
  obtained: number;
  total: number;
  percentage: number; // 0..100
  count: number;
}

export interface CourseMarks {
  courseCode: string;
  courseName: string;
  section: string | null;
  semester: string | null;
  assessments: Mark[];
  categories: CategoryStat[];
  /** Weighted percentage earned SO FAR, out of the weightage graded so far. */
  overallPercentage: number;
  /** Sum of weightage of graded assessments (how much of the course is decided). */
  gradedWeight: number;
}

export type Health = "good" | "borderline" | "struggling";

export function healthOf(pct: number): Health {
  if (pct >= 80) return "good";
  if (pct >= 65) return "borderline";
  return "struggling";
}

export const HEALTH_COLOR: Record<Health, string> = {
  good: "var(--success)",
  borderline: "var(--warning)",
  struggling: "var(--danger)",
};

// Group flat assessment rows into per-course summaries with category averages
// and an overall weighted percentage. "so far" semantics: we only count
// assessments that have been graded (obtained + total present).
export function groupMarks(marks: Mark[]): CourseMarks[] {
  const byCourse = new Map<string, Mark[]>();
  for (const m of marks) {
    const key = m.courseCode ?? "—";
    (byCourse.get(key) ?? byCourse.set(key, []).get(key)!).push(m);
  }

  const courses: CourseMarks[] = [];
  for (const [courseCode, assessments] of byCourse) {
    const first = assessments[0];

    // Category (type) averages.
    const catMap = new Map<string, CategoryStat>();
    for (const a of assessments) {
      const type = a.type ?? "Other";
      const stat =
        catMap.get(type) ??
        catMap
          .set(type, { type, obtained: 0, total: 0, percentage: 0, count: 0 })
          .get(type)!;
      stat.obtained += a.obtained ?? 0;
      stat.total += a.total ?? 0;
      stat.count += 1;
    }
    const categories = [...catMap.values()].map((c) => ({
      ...c,
      percentage: c.total > 0 ? (c.obtained / c.total) * 100 : 0,
    }));

    // Overall = weighted by each assessment's weightage.
    let weightedScore = 0;
    let gradedWeight = 0;
    for (const a of assessments) {
      if (a.total && a.total > 0 && a.weightage != null) {
        const frac = (a.obtained ?? 0) / a.total;
        weightedScore += frac * a.weightage;
        gradedWeight += a.weightage;
      }
    }
    const overallPercentage =
      gradedWeight > 0 ? (weightedScore / gradedWeight) * 100 : 0;

    courses.push({
      courseCode,
      courseName: first.courseName ?? courseCode,
      section: first.section,
      semester: first.semester,
      assessments,
      categories,
      overallPercentage,
      gradedWeight,
    });
  }

  return courses.sort((a, b) => a.courseCode.localeCompare(b.courseCode));
}
