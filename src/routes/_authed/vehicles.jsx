import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Truck, CircleDot, Navigation, Wrench } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/common/PageHeader";
import MiniStat from "@/components/common/MiniStat";
import DataTable from "@/components/common/DataTable";
import DetailDrawer, { DetailRow } from "@/components/common/DetailDrawer";
import StatusBadge from "@/components/common/StatusBadge";
import useCollection from "@/hooks/useCollection";
import { fmtNumber, timeAgo } from "@/lib/format";
import { selectClass } from "@/lib/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/vehicles")({
  component: VehiclesPage,
  head: () => ({ meta: [{ title: "Vehicle Management — ReliefSwarm" }] }),
});

const STATUSES = ["available", "en_route", "maintenance", "offline"];

function UtilizationBar({ value = 0 }) {
  const tone = value >= 80 ? "bg-warning" : value > 0 ? "bg-primary" : "bg-white/15";
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="h-1 w-16 overflow-hidden rounded-full bg-white/[0.07]">
        <span className={cn("block h-full rounded-full", tone)} style={{ width: `${Math.min(100, Math.max(3, value))}%` }} />
      </span>
      <span className="w-8 text-right font-mono text-[11.5px] text-slate-400">{Math.round(value)}%</span>
    </div>
  );
}

function VehiclesPage() {
  const { items, loading, refresh } = useCollection("Vehicle", {}, { sort: "registration" });
  const [type, setType] = useState("all");
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => (type === "all" ? items : items.filter((item) => item.type === type)), [items, type]);

  const totals = useMemo(
    () => ({
      available: items.filter((item) => item.status === "available").length,
      enRoute: items.filter((item) => item.status === "en_route").length,
      maintenance: items.filter((item) => item.status === "maintenance").length,
      capacity: items.reduce((sum, item) => sum + (item.status === "available" ? item.capacity_kg || 0 : 0), 0),
    }),
    [items]
  );

  const setStatus = async (vehicle, status) => {
    setSaving(true);
    try {
      await base44.entities.Vehicle.update(vehicle.id, { status });
      setSelected((prev) => (prev ? { ...prev, status } : prev));
      toast.success(`${vehicle.registration} marked ${status.replace("_", " ")}`);
      refresh();
    } catch (error) {
      toast.error(error?.message || "Could not update the vehicle");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "registration",
      header: "Vehicle",
      render: (row) => (
        <div>
          <p className="font-mono text-[12.5px] font-medium text-slate-100">{row.registration}</p>
          <p className="mt-0.5 text-[11px] capitalize text-slate-500">
            {row.type} · {row.depot}
          </p>
        </div>
      ),
    },
    { key: "driver_name", header: "Driver", render: (row) => <span className="text-[12px] text-slate-300">{row.driver_name || "—"}</span> },
    {
      key: "capacity_kg",
      header: "Capacity",
      align: "right",
      render: (row) => <span className="font-mono text-[12px] text-slate-400">{fmtNumber(row.capacity_kg)} kg</span>,
    },
    { key: "utilization_percent", header: "Utilisation", align: "right", render: (row) => <UtilizationBar value={row.utilization_percent} /> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "last_ping",
      header: "Last ping",
      align: "right",
      render: (row) => <span className="text-[11.5px] text-slate-500">{timeAgo(row.last_ping)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resources"
        title="Vehicle Management"
        description="Fleet readiness across every depot, with live utilisation, driver assignment and payload capacity available for dispatch."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={CircleDot} label="Available" value={totals.available} hint="Ready to dispatch" accent="text-success" />
        <MiniStat icon={Navigation} label="En route" value={totals.enRoute} hint="Carrying relief loads" accent="text-info" />
        <MiniStat icon={Wrench} label="In maintenance" value={totals.maintenance} hint="Temporarily unavailable" accent="text-warning" />
        <MiniStat icon={Truck} label="Idle capacity" value={`${fmtNumber(totals.capacity / 1000)}t`} hint="Available payload" accent="text-primary" />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        onRowClick={setSelected}
        searchKeys={["registration", "driver_name", "depot", "type"]}
        searchPlaceholder="Search registration, driver or depot…"
        pageSize={10}
        emptyTitle="No vehicles match this filter"
        emptyMessage="Try another vehicle class, or clear the search."
        toolbar={
          <select className={selectClass} value={type} onChange={(event) => setType(event.target.value)}>
            <option value="all">All classes</option>
            {["truck", "van", "ambulance", "boat", "helicopter", "pickup"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        }
      />

      <DetailDrawer
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.registration || ""}
        subtitle={selected?.depot}
        badge={selected ? <StatusBadge value={selected.status} /> : null}
      >
        {selected ? (
          <div className="space-y-5">
            <div>
              <DetailRow label="Class" value={selected.type} />
              <DetailRow label="Capacity" value={`${fmtNumber(selected.capacity_kg)} kg`} />
              <DetailRow label="Utilisation" value={`${Math.round(selected.utilization_percent || 0)}%`} />
              <DetailRow label="Driver" value={selected.driver_name} />
              <DetailRow label="Driver phone" value={selected.driver_phone} mono />
              <DetailRow label="Position" value={`${selected.lat?.toFixed(4)}, ${selected.lng?.toFixed(4)}`} mono />
              <DetailRow label="Last telemetry" value={timeAgo(selected.last_ping)} />
            </div>

            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">Set fleet status</p>
              <div className="flex flex-wrap gap-1.5">
                {STATUSES.map((value) => (
                  <button
                    key={value}
                    disabled={saving || selected.status === value}
                    onClick={() => setStatus(selected, value)}
                    className="rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[11.5px] capitalize text-slate-300 transition-colors hover:bg-white/[0.06] disabled:opacity-40"
                  >
                    {value.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </DetailDrawer>
    </div>
  );
}