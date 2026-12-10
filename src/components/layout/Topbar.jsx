import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, Menu, Search, LogOut, ChevronDown, User } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { NAV_ITEMS } from "@/lib/nav";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

function useClock() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function Topbar({ onOpenMenu, alerts = [] }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const now = useClock();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())).slice(0, 5);
  }, [query]);

  const unread = alerts.filter((alert) => !alert.read).length;

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-background/80 backdrop-blur-xl">
      <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          onClick={onOpenMenu}
          className="rounded-lg p-2 text-slate-300 transition-colors hover:bg-white/[0.06] lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 sm:flex">
          <span className="relative flex h-1.5 w-1.5 text-success live-dot">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-300">
            Operational
          </span>
          <span className="text-[11px] text-slate-600">|</span>
          <span className="text-[11px] text-slate-400">Bengaluru</span>
        </div>

        <div className="relative ml-auto w-full max-w-[320px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 140)}
            placeholder="Search operations…"
            className="h-9 w-full rounded-xl border border-white/[0.07] bg-white/[0.03] pl-9 pr-3 text-[13px] text-slate-200 placeholder:text-slate-500 focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {searchOpen && results.length ? (
            <div className="absolute left-0 right-0 top-11 overflow-hidden rounded-xl border border-white/10 bg-popover p-1 shadow-2xl">
              {results.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.to}
                    onMouseDown={() => {
                      navigate({ to: item.to });
                      setQuery("");
                      setSearchOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-slate-100"
                  >
                    <Icon className="h-4 w-4 text-slate-500" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="hidden flex-col items-end leading-tight xl:flex">
          <span className="font-mono text-[13px] text-slate-200">
            {now
              ? now.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  hour12: false,
                  timeZone: "Asia/Kolkata",
                })
              : "--:--:--"}
          </span>
          <span className="text-[10px] uppercase tracking-[0.1em] text-slate-500">
            {now
              ? now.toLocaleDateString("en-IN", {
                  weekday: "short",
                  day: "2-digit",
                  month: "short",
                  timeZone: "Asia/Kolkata",
                })
              : "IST"}
          </span>
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setAlertsOpen((open) => !open);
              setProfileOpen(false);
            }}
            className="relative rounded-lg p-2 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100"
            aria-label="Notifications"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unread ? (
              <span className="absolute right-1.5 top-1.5 flex h-2 w-2 items-center justify-center rounded-full bg-critical ring-2 ring-background" />
            ) : null}
          </button>
          {alertsOpen ? (
            <div className="absolute right-0 top-11 w-[320px] overflow-hidden rounded-xl border border-white/10 bg-popover shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                <p className="text-[13px] font-semibold text-slate-100">Notifications</p>
                <span className="text-[11px] text-slate-500">{alerts.length} recent</span>
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                {alerts.length ? (
                  alerts.map((alert, index) => (
                    <div key={index} className="border-b border-white/[0.04] px-4 py-3 last:border-0">
                      <div className="flex items-start gap-2">
                        <span
                          className={cn(
                            "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                            alert.tone === "critical"
                              ? "bg-critical"
                              : alert.tone === "warning"
                                ? "bg-warning"
                                : "bg-primary"
                          )}
                        />
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-medium text-slate-200">{alert.title}</p>
                          <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">
                            {alert.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="px-4 py-6 text-center text-[12px] text-slate-500">
                    No active notifications
                  </p>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setProfileOpen((open) => !open);
              setAlertsOpen(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] py-1 pl-1 pr-2 transition-colors hover:bg-white/[0.06]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary/90 to-info/90 text-[11px] font-bold text-[#04121b]">
              {initials(user?.full_name || user?.email || "RS")}
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-slate-500 sm:block" />
          </button>
          {profileOpen ? (
            <div className="absolute right-0 top-12 w-[232px] overflow-hidden rounded-xl border border-white/10 bg-popover shadow-2xl">
              <div className="border-b border-white/[0.06] px-4 py-3">
                <p className="truncate text-[13px] font-medium text-slate-100">
                  {user?.full_name || "Operations Lead"}
                </p>
                <p className="truncate text-[11px] text-slate-500">{user?.email || "—"}</p>
              </div>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  navigate({ to: "/settings" });
                }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[12.5px] text-slate-300 transition-colors hover:bg-white/[0.06]"
              >
                <User className="h-4 w-4 text-slate-500" />
                Profile & settings
              </button>
              <button
                onClick={() => logout()}
                className="flex w-full items-center gap-2 border-t border-white/[0.06] px-4 py-2.5 text-left text-[12.5px] text-slate-300 transition-colors hover:bg-white/[0.06]"
              >
                <LogOut className="h-4 w-4 text-slate-500" />
                Sign out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}