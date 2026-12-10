import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronLeft, X } from "lucide-react";
import { NAV_SECTIONS } from "@/lib/nav";
import { cn } from "@/lib/utils";

function Logo({ collapsed }) {
  return (
    <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-info shadow-[0_8px_24px_-8px_hsl(var(--primary)/0.9)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#04121b]" fill="none">
          <path
            d="M3 15c2.2 0 2.2-2.2 4.4-2.2S9.6 15 11.8 15s2.2-2.2 4.4-2.2S18.4 15 20.6 15"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M3 9.4c2.2 0 2.2-2.2 4.4-2.2S9.6 9.4 11.8 9.4s2.2-2.2 4.4-2.2 2.2 2.2 4.4 2.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      </span>
      {!collapsed ? (
        <div className="min-w-0">
          <p className="font-heading text-[15px] font-semibold leading-tight tracking-[0.06em] text-slate-50">
            RELIEFSWARM
          </p>
          <p className="mt-0.5 truncate text-[10px] uppercase tracking-[0.16em] text-slate-500">
            Intelligence that moves relief
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default function Sidebar({ collapsed, mobileOpen, onClose, onToggleCollapse }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <>
      <div
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-300 lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/[0.06] bg-sidebar transition-all duration-300 ease-out",
          collapsed ? "lg:w-[78px]" : "lg:w-[264px]",
          "w-[272px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex h-[68px] items-center justify-between px-4">
          <Logo collapsed={collapsed} />
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} className="mb-5">
              {!collapsed ? (
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-600">
                  {section.label}
                </p>
              ) : (
                <div className="mx-auto mb-2 h-px w-6 bg-white/10" />
              )}
              <ul className="space-y-0.5">
                {section.items.map((item) => {
                  const active = isActive(item.to);
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        onClick={onClose}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200",
                          collapsed && "justify-center px-0",
                          active
                            ? "bg-white/[0.07] text-slate-50"
                            : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
                        )}
                      >
                        {active ? (
                          <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r-full bg-primary" />
                        ) : null}
                        <Icon
                          className={cn(
                            "h-[17px] w-[17px] shrink-0 transition-colors",
                            active ? "text-primary" : "text-slate-500 group-hover:text-slate-300"
                          )}
                          strokeWidth={1.9}
                        />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/[0.06] p-3">
          {!collapsed ? (
            <div className="mb-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-3">
              <div className="flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5 text-success live-dot">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                </span>
                <p className="text-[11px] font-medium text-slate-200">Swarm online</p>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                6 agents active · Bengaluru ops
              </p>
            </div>
          ) : null}
          <button
            onClick={onToggleCollapse}
            className={cn(
              "hidden w-full items-center gap-2 rounded-xl px-3 py-2 text-[12px] text-slate-500 transition-colors hover:bg-white/[0.04] hover:text-slate-200 lg:flex",
              collapsed && "justify-center px-0"
            )}
          >
            <ChevronLeft className={cn("h-4 w-4 transition-transform duration-300", collapsed && "rotate-180")} />
            {!collapsed ? <span>Collapse</span> : null}
          </button>
        </div>
      </aside>
    </>
  );
}