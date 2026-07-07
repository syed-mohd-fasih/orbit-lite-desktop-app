// Shared helpers for the per-semester filters on Marks / Attendance / GPA.
//
// Semester strings from the portal vary ("Fall 2024", "2024-Spring", "Spring
// 2025", …). We sort them newest-first with a best-effort key: year desc, then
// season order desc. Anything unparseable falls back to string compare, so it
// still yields a stable, deduped list.

const SEASON: Record<string, number> = {
  spring: 1,
  summer: 2,
  fall: 3,
  autumn: 3,
  winter: 4,
};

function seasonRank(s: string): number {
  const lower = s.toLowerCase();
  for (const name in SEASON) if (lower.includes(name)) return SEASON[name];
  return 0;
}

function yearOf(s: string): number {
  const m = s.match(/\d{4}/);
  return m ? parseInt(m[0], 10) : 0;
}

/** Unique semesters, most recent first. */
export function sortSemesters(list: string[]): string[] {
  return [...new Set(list.filter(Boolean))].sort((a, b) => {
    const ya = yearOf(a);
    const yb = yearOf(b);
    if (ya !== yb) return yb - ya;
    const sa = seasonRank(a);
    const sb = seasonRank(b);
    if (sa !== sb) return sb - sa;
    return b.localeCompare(a);
  });
}

/** Pull the sorted, unique semesters out of any rows that carry `semester`. */
export function uniqueSemesters<T extends { semester?: string | null }>(
  items: T[],
): string[] {
  return sortSemesters(items.map((i) => i.semester ?? ""));
}
