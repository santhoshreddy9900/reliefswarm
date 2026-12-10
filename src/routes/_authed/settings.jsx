import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut, ShieldCheck, Bell, Bot, MapPin, Clock } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Panel from "@/components/common/Panel";
import { useAuth } from "@/lib/AuthContext";
import { initials } from "@/lib/format";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/settings")({
  component: SettingsPage,
  head: () => ({ meta: [{ title: "Settings — ReliefSwarm" }] }),
});

const NOTIFICATIONS = [
  { key: "critical", label: "Critical incident alerts", description: "Push to the notification centre the moment severity changes." },
  { key: "supply", label: "Supply threshold warnings", description: "Warn when any SKU falls to its reorder level." },
  { key: "transport", label: "Route and closure changes", description: "Notify when a corridor used by an active order closes." },
];

const AGENT_PREFS = [
  { key: "sentinel", label: "Sentinel", description: "Continuous hazard monitoring" },
  { key: "atlas", label: "Atlas", description: "Inventory readiness checks" },
  { key: "vector", label: "Vector", description: "Route optimisation" },
  { key: "dispatch", label: "Dispatch", description: "Order allocation" },
  { key: "relay", label: "Relay", description: "Field communications" },
  { key: "strategist", label: "Strategist", description: "Command synthesis" },
];

const STORAGE_KEY = "reliefswarm.preferences";

function SettingsPage() {
  const { user, logout } = useAuth();
  const [prefs, setPrefs] = useState({
    notifications: { critical: true, supply: true, transport: true },
    agents: { sentinel: true, atlas: true, vector: true, dispatch: true, relay: true, strategist: true },
  });

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) setPrefs((prev) => ({ ...prev, ...JSON.parse(stored) }));
    } catch {
      // ignore malformed preferences
    }
  }, []);

  const toggle = (group, key) => {
    setPrefs((prev) => {
      const next = { ...prev, [group]: { ...prev[group], [key]: !prev[group][key] } };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System"
        title="Settings"
        description="Operator profile, alert routing and which agents participate in swarm runs for this workspace."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-1" title="Operator profile">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-info font-heading text-sm font-bold text-[#04121b]">
              {initials(user?.full_name || user?.email || "RS")}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-slate-100">{user?.full_name || "Operations lead"}</p>
              <p className="truncate text-[11.5px] text-slate-500">{user?.email}</p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <span className="flex items-center gap-2 text-[11.5px] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-success" /> Access level
              </span>
              <span className="text-[11.5px] font-medium capitalize text-slate-200">{user?.role || "user"}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <span className="flex items-center gap-2 text-[11.5px] text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-primary" /> Operating region
              </span>
              <span className="text-[11.5px] font-medium text-slate-200">Bengaluru</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <span className="flex items-center gap-2 text-[11.5px] text-slate-400">
                <Clock className="h-3.5 w-3.5 text-info" /> Time standard
              </span>
              <span className="text-[11.5px] font-medium text-slate-200">IST (UTC+5:30)</span>
            </div>
          </div>

          <button
            onClick={() => logout()}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] px-3 py-2.5 text-[12.5px] font-medium text-slate-300 transition-colors hover:bg-white/[0.06]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </Panel>

        <Panel title="Alert routing" subtitle="What reaches your notification centre" icon={Bell}>
          <div className="space-y-3">
            {NOTIFICATIONS.map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-slate-200">{item.label}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{item.description}</p>
                </div>
                <Switch
                  checked={Boolean(prefs.notifications[item.key])}
                  onCheckedChange={() => toggle("notifications", item.key)}
                  className="mt-0.5 data-[state=checked]:bg-primary"
                />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Agent participation" subtitle="Agents included in each swarm run" icon={Bot}>
          <div className="space-y-2">
            {AGENT_PREFS.map((item) => (
              <div
                key={item.key}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors",
                  prefs.agents[item.key] ? "border-white/[0.08] bg-white/[0.03]" : "border-white/[0.05] bg-transparent"
                )}
              >
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-slate-200">{item.label}</p>
                  <p className="text-[10.5px] text-slate-500">{item.description}</p>
                </div>
                <Switch
                  checked={Boolean(prefs.agents[item.key])}
                  onCheckedChange={() => toggle("agents", item.key)}
                  className="data-[state=checked]:bg-primary"
                />
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="About this workspace" subtitle="ReliefSwarm deployment">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.1em] text-slate-500">Platform</p>
            <p className="mt-1 text-[12.5px] text-slate-200">ReliefSwarm · Intelligence That Moves Relief</p>
          </div>
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.1em] text-slate-500">Coordination model</p>
            <p className="mt-1 text-[12.5px] text-slate-200">Six-agent sequential swarm</p>
          </div>
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.1em] text-slate-500">Data sources</p>
            <p className="mt-1 text-[12.5px] text-slate-200">Incident, supply, fleet and order records</p>
          </div>
        </div>
      </Panel>
    </div>
  );
}