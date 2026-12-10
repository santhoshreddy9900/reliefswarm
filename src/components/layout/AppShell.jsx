import { useState } from "react";
import { Outlet } from "@tanstack/react-router";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import useCollection from "@/hooks/useCollection";
import { cn } from "@/lib/utils";

export default function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { items: alerts } = useCollection("Alert", {}, { sort: "-created_date", limit: 12 });

  const notifications = alerts.map((alert) => ({
    title: alert.title,
    message: alert.message,
    tone: alert.severity === "critical" ? "critical" : alert.severity === "high" ? "warning" : "info",
    read: Boolean(alert.is_read),
  }));

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onToggleCollapse={() => setCollapsed((value) => !value)}
      />
      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-300 ease-out",
          collapsed ? "lg:pl-[78px]" : "lg:pl-[264px]"
        )}
      >
        <Topbar onOpenMenu={() => setMobileOpen(true)} alerts={notifications} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-[1440px] animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}