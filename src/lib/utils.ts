import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// The shadcn helper: merge conditional classes (clsx) and de-conflict
// overlapping Tailwind utilities (tailwind-merge), e.g. cn("p-2", "p-4") -> "p-4".
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
