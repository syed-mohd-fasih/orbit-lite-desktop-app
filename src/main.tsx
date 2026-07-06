import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { ThemeProvider } from "@/lib/theme";
import { UpdaterProvider } from "@/lib/updater-context";
import { AppLayout } from "@/components/layout/AppLayout";
import Dashboard from "@/pages/Dashboard";
import Marks from "@/pages/Marks";
import MarksDetail from "@/pages/MarksDetail";
import Attendance from "@/pages/Attendance";
import GpaPredictor from "@/pages/GpaPredictor";
import Transcript from "@/pages/Transcript";
import Settings from "@/pages/Settings";
import Profile from "@/pages/Profile";
import { Placeholder } from "@/pages/Placeholder";
import "./index.css";

// All routes live under the persistent AppLayout (sidebar + content).
// Placeholder screens depend on sources not built yet (Excel / Google APIs).
const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "marks", element: <Marks /> },
      { path: "marks/:code", element: <MarksDetail /> },
      { path: "attendance", element: <Attendance /> },
      { path: "gpa", element: <GpaPredictor /> },
      { path: "transcript", element: <Transcript /> },
      {
        path: "timetable",
        element: (
          <Placeholder
            title="Timetable"
            message="No timetable yet. Import your university Excel sheet to build it. (Import flow coming soon.)"
          />
        ),
      },
      {
        path: "coursework",
        element: (
          <Placeholder
            title="Coursework"
            message="Connect your Google account to see assignments across all courses."
          />
        ),
      },
      {
        path: "announcements",
        element: (
          <Placeholder
            title="Announcements"
            message="Connect Gmail and Classroom to see a unified announcement feed."
          />
        ),
      },
      {
        path: "opportunities",
        element: (
          <Placeholder
            title="Opportunities"
            message="Connect Gmail to auto-parse career and internship emails."
          />
        ),
      },
      { path: "settings", element: <Settings /> },
      { path: "profile", element: <Profile /> },
    ],
  },
]);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <UpdaterProvider>
        <RouterProvider router={router} />
      </UpdaterProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
