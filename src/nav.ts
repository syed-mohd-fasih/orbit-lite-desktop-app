import {
  LayoutDashboard,
  GraduationCap,
  CalendarCheck,
  CalendarDays,
  Calculator,
  ScrollText,
  BookOpen,
  Megaphone,
  Briefcase,
  Settings,
  User,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string | null; // null = top-level, ungrouped
  items: NavItem[];
}

// Mirrors the spec's tree. The router builds routes from these paths, and the
// sidebar renders them — one source of truth, so they can never drift apart.
export const NAV: NavGroup[] = [
  {
    label: null,
    items: [{ label: "Dashboard", path: "/", icon: LayoutDashboard }],
  },
  {
    label: "Academics",
    items: [
      { label: "Marks", path: "/marks", icon: GraduationCap },
      { label: "Attendance", path: "/attendance", icon: CalendarCheck },
      { label: "Timetable", path: "/timetable", icon: CalendarDays },
      { label: "GPA Predictor", path: "/gpa", icon: Calculator },
      { label: "Transcript", path: "/transcript", icon: ScrollText },
    ],
  },
  {
    label: "Campus",
    items: [
      { label: "Coursework", path: "/coursework", icon: BookOpen },
      { label: "Announcements", path: "/announcements", icon: Megaphone },
      { label: "Opportunities", path: "/opportunities", icon: Briefcase },
    ],
  },
  {
    label: null,
    items: [
      { label: "Settings", path: "/settings", icon: Settings },
      { label: "Profile", path: "/profile", icon: User },
    ],
  },
];
