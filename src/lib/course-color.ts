// A stable color per course, used everywhere a course is visualised (marks
// cards, attendance calendar, future timetable blocks). The SAME course code
// always maps to the SAME color across the whole app — that's the brand rule.
//
// We hash the course code into a fixed palette so colors are deterministic
// without persisting anything.

const PALETTE = [
  "#4f46e5", // indigo
  "#8b5cf6", // violet
  "#0ea5e9", // sky
  "#14b8a6", // teal
  "#f59e0b", // amber
  "#ec4899", // pink
  "#10b981", // emerald
  "#f43f5e", // rose
  "#6366f1", // indigo-lift
  "#a855f7", // purple
];

export function courseColor(courseCode: string | null | undefined): string {
  if (!courseCode) return "#9ca3af"; // grey fallback
  let hash = 0;
  for (let i = 0; i < courseCode.length; i++) {
    hash = (hash * 31 + courseCode.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}
