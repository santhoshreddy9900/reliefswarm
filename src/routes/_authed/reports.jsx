import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  AreaChart,
  Area,
} from "recharts";
import { CheckCircle2, Clock, PackageX, Truck } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Panel from "@/components/common/Panel";
import MiniStat from "@/components/common/MiniStat";
import useCollection from "@/hooks/useCollection";
import { fmtCompact, fmtNumber } from "@/lib/format";

export const Route = createFileRoute("/_authed/reports")({
  component: ReportsPage,
  head: () => ({ meta: [{ title: "Reports & Analytics — ReliefSwarm" }] }),
});

const tooltipStyle = {
  background: "hsl(218 39% 14%)",
  border: "1px solid hsl(217 30% 22%)",
  borderRadius: 12,
  fontSize: 12,
  color: "#F1F5F9",
  boxShadow: "0 18px 40px rgba(0,0,0,0.5)",
};

const STATUS_COLORS = {
  pending: "#F5A623",
  assigned: "#4389FF",
  in_transit: "#28C5E8",
  delivered: "#22C58B",
  delayed: "#F04452",
  cancelled: "#64748B",
};

const CATEGORY_COLORS = {
  food: "#F5A623",
  water: "#28C5E8",
  medical: "#F04452",
  shelter: "#8B7BF7",
  fuel: "#94A3B8",
  equipment: "#22C58B",
};

function ReportsPage() {
  const { items: orders } = useCollection("ReliefOrder", {}, { sort: "-created_date" });
  const { items: supplies } = useCollection("SupplyItem", {}, { sort: "-quantity_available" });
  const { items: vehicles } = useCollection("Vehicle", {}, { sort: "registration" });
  const { items: disasters } = useCollection("Disaster", {}, { sort: "-reported_at" });

  const stats = useMemo(() => {
    const delivered = orders.filter((order) => order.status === "delivered");
    const onTime = delivered.filter(
      (order) => !order.eta || !order.delivered_at || new Date(order.delivered_at) <= new Date(order.eta)
    );
    const unitsDelivered = delivered.reduce((sum, order) => sum + (order.total_units || 0), 0);
    const lowStock = supplies.filter((item) => item.quantity_available <= item.reorder_level);
    return {
      delivered: delivered.length,
      onTimeRate: delivered.length ? Math.round((onTime.length / delivered.length) * 100) : 0,
      unitsDelivered,
      lowStock: lowStock.length,
      utilisation: vehicles.length
        ? Math.round(vehicles.reduce((sum, vehicle) => sum + (vehicle.utilization_percent || 0), 0) / vehicles.length)
        : 0,
    };
  }, [orders, supplies, vehicles]);

  const orderStatus = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => {
      map.set(order.status, (map.get(order.status) || 0) + 1);
    });
    return Array.from(map.entries()).map(([status, count]) => ({
      status: status.replace("_", " "),
      count,
      color: STATUS_COLORS[status] || "#64748B",
    }));
  }, [orders]);

  const inventoryByCategory = useMemo(() => {
    const map = new Map();
    supplies.forEach((item) => {
      const current = map.get(item.category) || { available: 0, reserved: 0 };
      map.set(item.category, {
        available: current.available + (item.quantity_available || 0),
        reserved: current.reserved + (item.quantity_reserved || 0),
      });
    });
    return Array.from(map.entries())
      .map(([category, values]) => ({
        category,
        available: values.available,
        reserved: values.reserved,
        color: CATEGORY_COLORS[category] || "#64748B",
      }))
      .sort((a, b) => b.available - a.available);
  }, [supplies]);

  const fleetMix = useMemo(() => {
    const map = new Map();
    vehicles.forEach((vehicle) => {
      map.set(vehicle.status, (map.get(vehicle.status) || 0) + 1);
    });
    return Array.from(map.entries()).map(([status, count]) => ({
      name: status.replace("_", " "),
      value: count,
      color:
        status === "available" ? "#22C58B" : status === "en_route" ? "#28C5E8" : status === "maintenance" ? "#F5A623" : "#64748B",
    }));
  }, [vehicles]);

  const activity = useMemo(() => {
    const days = Array.from({ length: 8 }).map((_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (7 - index));
      return date;
    });
    return days.map((day) => {
      const key = day.toISOString().slice(0, 10);
      const next = new Date(day.getTime() + 86400000).toISOString().slice(0, 10);
      return {
        label: day.toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" }),
        raised: orders.filter((order) => (order.created_date || "").slice(0, 10) === key).length,
        delivered: orders.filter((order) => (order.delivered_at || "").slice(0, 10) === key).length,
        _key: key,
        _next: next,
      };
    });
  }, [orders]);

  const priorityMix = useMemo(() => {
    const levels = ["critical", "high", "medium", "low"];
    return levels.map((level) => ({
      level,
      count: orders.filter((order) => order.priority === level).length,
      color: level === "critical" ? "#F04452" : level === "high" ? "#F5A623" : level === "medium" ? "#4389FF" : "#22C58B",
    }));
  }, [orders]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Intelligence"
        title="Reports & Analytics"
        description="Delivery performance, supply posture and fleet utilisation computed from live operational records."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={CheckCircle2} label="Deliveries completed" value={stats.delivered} hint={`${fmtCompact(stats.unitsDelivered)} units delivered`} accent="text-success" />
        <MiniStat icon={Clock} label="On-time rate" value={`${stats.onTimeRate}%`} hint="Against promised ETA" accent="text-primary" />
        <MiniStat icon={PackageX} label="SKUs below reorder" value={stats.lowStock} hint="Replenishment needed" accent="text-warning" />
        <MiniStat icon={Truck} label="Fleet utilisation" value={`${stats.utilisation}%`} hint={`${vehicles.length} vehicles tracked`} accent="text-info" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Relief order workflow" subtitle="Orders by lifecycle stage">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orderStatus} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid stroke="hsl(217 30% 18%)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="status" tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={34} animationDuration={800}>
                  {orderStatus.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Supply availability vs reservations" subtitle="Units by category">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventoryByCategory} layout="vertical" margin={{ left: 4, right: 12, top: 4 }}>
                <CartesianGrid horizontal={false} stroke="hsl(217 30% 18%)" strokeDasharray="3 6" />
                <XAxis type="number" tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value) => fmtCompact(value)} />
                <YAxis type="category" dataKey="category" tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} width={78} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="available" name="Available" fill="#28C5E8" radius={[0, 4, 4, 0]} barSize={12} animationDuration={800} />
                <Bar dataKey="reserved" name="Reserved" fill="#4389FF" radius={[0, 4, 4, 0]} barSize={12} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Response activity" subtitle="Orders raised vs deliveries completed">
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activity} margin={{ left: -18, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="reportRaised" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#28C5E8" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#28C5E8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="reportDelivered" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22C58B" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#22C58B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="hsl(217 30% 18%)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} width={44} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="raised" name="Orders raised" stroke="#28C5E8" strokeWidth={2} fill="url(#reportRaised)" />
                <Area type="monotone" dataKey="delivered" name="Delivered" stroke="#22C58B" strokeWidth={2} fill="url(#reportDelivered)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2">
          <Panel title="Fleet status" subtitle="Vehicles by state">
            <div className="relative h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={fleetMix} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="88%" paddingAngle={2} stroke="none">
                    {fleetMix.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-heading text-2xl font-semibold text-slate-50">{vehicles.length}</span>
                <span className="text-[10px] uppercase tracking-[0.12em] text-slate-500">Vehicles</span>
              </div>
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-1.5">
              {fleetMix.map((entry) => (
                <li key={entry.name} className="flex items-center gap-1.5 text-[11px] capitalize text-slate-400">
                  <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
                  {entry.name}
                  <span className="ml-auto font-mono text-slate-300">{entry.value}</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Priority mix" subtitle="Open and closed orders">
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityMix} margin={{ left: -24, right: 8, top: 8 }}>
                  <CartesianGrid stroke="hsl(217 30% 18%)" strokeDasharray="3 6" vertical={false} />
                  <XAxis dataKey="level" tick={{ fill: "#94A3B8", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="count" radius={[5, 5, 0, 0]} barSize={22}>
                    {priorityMix.map((entry) => (
                      <Cell key={entry.level} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {fmtNumber(disasters.reduce((sum, item) => sum + (item.affected_population || 0), 0))} people affected across{" "}
              {disasters.length} incidents.
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}