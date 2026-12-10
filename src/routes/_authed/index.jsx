import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  TriangleAlert,
  Users,
  Package,
  Truck,
  ClipboardList,
  CheckCircle2,
  MapPin,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Panel from "@/components/common/Panel";
import StatCard from "@/components/dashboard/StatCard";
import IncidentTable from "@/components/dashboard/IncidentTable";
import AgentFeed from "@/components/dashboard/AgentFeed";
import { SeverityDonut, OrderFlowBars, ActivityTimeline } from "@/components/dashboard/Charts";
import StatusBadge from "@/components/common/StatusBadge";
import useCollection from "@/hooks/useCollection";
import { fmtCompact } from "@/lib/format";

export const Route = createFileRoute("/_authed/")({
  component: OverviewPage,
  head: () => ({ meta: [{ title: "Command Overview — ReliefSwarm" }] }),
});

const SEVERITY_RANK = { critical: 0, high: 1, moderate: 2, low: 3 };
const SEVERITY_COLOR = { critical: "#F04452", high: "#F5A623", moderate: "#4389FF", low: "#22C58B" };
const STATUS_COLOR = { pending: "#F5A623", assigned: "#4389FF", in_transit: "#28C5E8", delivered: "#22C58B", delayed: "#F04452", cancelled: "#64748B" };

function OverviewPage() {
  const { items: disasters, loading: disastersLoading } = useCollection("Disaster", {}, { sort: "-reported_at" });
  const { items: supplies, loading: suppliesLoading } = useCollection("SupplyItem", {}, { sort: "-quantity_available" });
  const { items: vehicles, loading: vehiclesLoading } = useCollection("Vehicle", {}, { sort: "registration" });
  const { items: orders, loading: ordersLoading } = useCollection("ReliefOrder", {}, { sort: "-created_date" });
  const { items: runs } = useCollection("AgentRun", {}, { sort: "-created_date" });

  const totals = useMemo(() => {
    const active = disasters.filter((item) => ["active", "escalating"].includes(item.status));
    const delivered = orders.filter((order) => order.status === "delivered");
    const weekAgo = Date.now() - 7 * 86400000;
    return {
      active: active.length,
      critical: disasters.filter((item) => item.severity === "critical").length,
      districts: new Set(disasters.map((item) => item.district)).size,
      affected: disasters.reduce((sum, item) => sum + (item.affected_population || 0), 0),
      evacuated: disasters.reduce((sum, item) => sum + (item.evacuated || 0), 0),
      shelters: disasters.reduce((sum, item) => sum + (item.shelters_open || 0), 0),
      supplyUnits: supplies.reduce((sum, item) => sum + (item.quantity_available || 0), 0),
      lowStock: supplies.filter((item) => item.quantity_available <= item.reorder_level).length,
      availableVehicles: vehicles.filter((vehicle) => vehicle.status === "available").length,
      utilisation: vehicles.length
        ? Math.round(vehicles.reduce((sum, vehicle) => sum + (vehicle.utilization_percent || 0), 0) / vehicles.length)
        : 0,
      openOrders: orders.filter((order) => ["pending", "assigned"].includes(order.status)).length,
      criticalOrders: orders.filter((order) => order.priority === "critical" && order.status !== "delivered").length,
      delivered: delivered.length,
      deliveredThisWeek: delivered.filter((order) => order.delivered_at && new Date(order.delivered_at).getTime() >= weekAgo).length,
      deliveredUnits: delivered.reduce((sum, order) => sum + (order.total_units || 0), 0),
    };
  }, [disasters, supplies, vehicles, orders]);

  const severityData = useMemo(() => {
    const levels = ["critical", "high", "moderate", "low"];
    return levels
      .map((level) => ({
        name: level.charAt(0).toUpperCase() + level.slice(1),
        value: disasters.filter((item) => item.severity === level).length,
        color: SEVERITY_COLOR[level],
      }))
      .filter((entry) => entry.value > 0);
  }, [disasters]);

  const orderFlow = useMemo(() => {
    const stages = ["pending", "assigned", "in_transit", "delivered", "delayed"];
    return stages.map((status) => ({
      status: status.replace("_", " "),
      count: orders.filter((order) => order.status === status).length,
      color: STATUS_COLOR[status],
    }));
  }, [orders]);

  const activity = useMemo(() => {
    const days = Array.from({ length: 10 }).map((_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (9 - index));
      return date;
    });
    return days.map((day) => {
      const key = day.toISOString().slice(0, 10);
      return {
        label: day.toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" }),
        raised: orders.filter((order) => (order.created_date || "").slice(0, 10) === key).length,
        delivered: orders.filter((order) => (order.delivered_at || "").slice(0, 10) === key).length,
      };
    });
  }, [orders]);

  const incidents = useMemo(
    () =>
      [...disasters]
        .sort((a, b) => (SEVERITY_RANK[a.severity] ?? 4) - (SEVERITY_RANK[b.severity] ?? 4))
        .slice(0, 5),
    [disasters]
  );

  const agentRuns = useMemo(() => {
    const latest = runs[0];
    if (!latest?.steps?.length) return [];
    return latest.steps
      .slice(0, 4)
      .map((step, index) => ({
        id: `${latest.id}-${index}`,
        agent: step.agent,
        stage: step.stage,
        status: step.status === "completed" ? "completed" : step.status,
        summary: step.summary,
        created_at: latest.created_date,
      }));
  }, [runs]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Bengaluru operations · live"
        title="Command Overview"
        description="A single operational picture of active emergencies, relief supply readiness and agent-driven coordination across the district."
        actions={
          <>
            <Link
              to="/map"
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-[12.5px] font-medium text-slate-200 transition-colors hover:bg-white/[0.07]"
            >
              <MapPin className="h-4 w-4 text-slate-400" />
              Live map
            </Link>
            <Link
              to="/command-centre"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-[12.5px] font-semibold text-primary-foreground transition-transform hover:scale-[1.02] active:scale-[0.99]"
            >
              <Sparkles className="h-4 w-4" />
              Run AI swarm
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Active disasters"
          value={totals.active}
          loading={disastersLoading}
          icon={TriangleAlert}
          accent="#F04452"
          details={[
            { label: "Critical", value: String(totals.critical) },
            { label: "Districts", value: String(totals.districts) },
          ]}
        />
        <StatCard
          title="Affected population"
          value={totals.affected}
          loading={disastersLoading}
          icon={Users}
          accent="#4389FF"
          details={[
            { label: "Evacuated", value: fmtCompact(totals.evacuated) },
            { label: "Shelters", value: String(totals.shelters) },
          ]}
        />
        <StatCard
          title="Available supplies"
          value={totals.supplyUnits}
          suffix="units"
          loading={suppliesLoading}
          icon={Package}
          accent="#28C5E8"
          details={[
            { label: "SKUs", value: String(supplies.length) },
            { label: "Low stock", value: String(totals.lowStock) },
          ]}
        />
        <StatCard
          title="Available vehicles"
          value={totals.availableVehicles}
          loading={vehiclesLoading}
          icon={Truck}
          accent="#22C58B"
          details={[
            { label: "Fleet", value: String(vehicles.length) },
            { label: "Utilisation", value: `${totals.utilisation}%` },
          ]}
        />
        <StatCard
          title="Pending relief orders"
          value={totals.openOrders}
          loading={ordersLoading}
          icon={ClipboardList}
          accent="#F5A623"
          details={[
            { label: "Critical", value: String(totals.criticalOrders) },
            { label: "Total", value: String(orders.length) },
          ]}
        />
        <StatCard
          title="Completed deliveries"
          value={totals.delivered}
          loading={ordersLoading}
          icon={CheckCircle2}
          accent="#22C58B"
          details={[
            { label: "This week", value: String(totals.deliveredThisWeek) },
            { label: "Units", value: fmtCompact(totals.deliveredUnits) },
          ]}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Disaster severity"
          subtitle="Distribution across active incidents"
          action={<StatusBadge value="live" label="Live" tone="low" />}
        >
          {severityData.length ? (
            <>
              <SeverityDonut data={severityData} />
              <ul className="mt-4 grid grid-cols-2 gap-2">
                {severityData.map((item) => (
                  <li key={item.name} className="flex items-center gap-2 text-[11.5px] text-slate-400">
                    <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
                    {item.name}
                    <span className="ml-auto font-mono text-slate-300">{item.value}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="py-12 text-center text-[12px] text-slate-500">No incidents recorded yet.</p>
          )}
        </Panel>

        <Panel title="Relief order workflow" subtitle="Orders by current stage">
          <OrderFlowBars data={orderFlow} />
        </Panel>

        <Panel title="Response activity" subtitle="Orders raised vs deliveries completed">
          <ActivityTimeline data={activity} />
          <div className="mt-3 flex items-center gap-5 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#28C5E8]" /> Orders raised
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#22C58B]" /> Deliveries
            </span>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Active incidents"
          subtitle="Highest severity first"
          action={
            <Link
              to="/disasters"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary transition-opacity hover:opacity-80"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
          bodyClassName="pt-1"
        >
          {incidents.length ? (
            <IncidentTable incidents={incidents} />
          ) : (
            <p className="px-1 py-10 text-center text-[12px] text-slate-500">No incidents reported. The district is clear.</p>
          )}
        </Panel>

        <Panel
          title="Agent activity"
          subtitle={runs[0] ? `Latest run · ${runs[0].run_code}` : "Latest swarm operations"}
          action={
            <Link
              to="/command-centre"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary transition-opacity hover:opacity-80"
            >
              Open <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {agentRuns.length ? (
            <AgentFeed runs={agentRuns} />
          ) : (
            <p className="py-10 text-center text-[12px] leading-relaxed text-slate-500">
              No swarm runs yet. Launch the agent chain from the Command Centre.
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}