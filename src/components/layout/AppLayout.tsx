import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { UpdateBanner } from "@/components/updater/UpdateBanner";

// The persistent shell: collapsible sidebar on the left, routed page on the
// right. Collapse state persists so the app remembers your preference.
export function AppLayout() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("orbit-sidebar-collapsed") === "1",
  );

  const toggle = () => {
    setCollapsed((c) => {
      const next = !c;
      localStorage.setItem("orbit-sidebar-collapsed", next ? "1" : "0");
      return next;
    });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <UpdateBanner />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-8 py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
