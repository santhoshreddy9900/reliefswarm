import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ClipboardList, Clock, Truck, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/common/PageHeader";
import MiniStat from "@/components/common/MiniStat";
import DataTable from "@/components/common/DataTable";
import DetailDrawer, { DetailRow } from "@/components/common/DetailDrawer";
import StatusBadge from "@/components/common/StatusBadge";
import OrderForm from "@/components/orders/OrderForm";
import useCollection from "@/hooks/useCollection";
import { fmtDateTime, fmtNumber } from "@/lib/format";
import { selectClass } from "@/lib/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/orders")({
  component: OrdersPage,
  head: () => ({ meta: [{ title: "Relief Orders — ReliefSwarm" }] }),
});

const FLOW = { pending: "assigned", assigned: "in_transit", in_transit: "delivered" };
const NEXT_LABEL = { pending: "Assign to supplier", assigned: "Mark in transit", in_transit: "Confirm delivery" };

function OrdersPage() {
  const { items: orders, loading, refresh } = useCollection("ReliefOrder", {}, { sort: "-created_date" });
  const { items: vehicles, refresh: refreshVehicles } = useCollection("Vehicle", {}, { sort: "registration" });
  const { items: disasters } = useCollection("Disaster", {}, { sort: "-reported_at" });
  const { items: suppliers } = useCollection("Supplier", {}, { sort: "name" });

  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [vehicleId, setVehicleId] = useState("");

  const counts = useMemo(() => {
    const base = { all: orders.length, pending: 0, assigned: 0, in_transit: 0, delivered: 0, delayed: 0 };
    orders.forEach((order) => {
      if (base[order.status] !== undefined) base[order.status] += 1;
    });
    return base;
  }, [orders]);

  const filtered = useMemo(
    () => (statusFilter === "all" ? orders : orders.filter((order) => order.status === statusFilter)),
    [orders, statusFilter]
  );

  const openOrder = (order) => {
    setSelected(order);
    setVehicleId(order.vehicle_id || "");
  };

  const advance = async (order) => {
    const next = FLOW[order.status];
    if (!next) return;
    const patch = { status: next };
    if (next === "delivered") patch.delivered_at = new Date().toISOString();
    if (next === "assigned" && vehicleId) {
      const vehicle = vehicles.find((item) => item.id === vehicleId);
      patch.vehicle_id = vehicle?.id;
      patch.vehicle_registration = vehicle?.registration;
      patch.eta = new Date(Date.now() + 90 * 60000).toISOString();
      patch.assigned_agent = "Dispatch";
      if (vehicle) {
        await base44.entities.Vehicle.update(vehicle.id, {
          status: "en_route",
          utilization_percent: 68,
          assigned_order_id: order.id,
        });
        refreshVehicles();
      }
    }
    setSaving(true);
    try {
      await base44.entities.ReliefOrder.update(order.id, patch);
      setSelected({ ...order, ...patch });
      toast.success(`Order moved to ${next.replace("_", " ")}`);
      refresh();
    } catch (error) {
      toast.error(error?.message || "Could not update the order");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "order_code",
      header: "Order",
      render: (row) => (
        <div>
          <p className="font-mono text-[12.5px] font-medium text-slate-100">{row.order_code}</p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">{row.items_summary}</p>
        </div>
      ),
    },
    { key: "disaster_name", header: "Incident", render: (row) => <span className="text-[12px] text-slate-300">{row.disaster_name || "—"}</span> },
    { key: "priority", header: "Priority", render: (row) => <StatusBadge value={row.priority} /> },
    {
      key: "destination",
      header: "Destination",
      render: (row) => (
        <div>
          <p className="text-[12px] text-slate-300">{row.destination}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">{row.district}</p>
        </div>
      ),
    },
    { key: "total_units", header: "Units", align: "right", render: (row) => <span className="font-mono text-[12px] text-slate-400">{fmtNumber(row.total_units)}</span> },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "eta",
      header: "ETA",
      align: "right",
      render: (row) => <span className="text-[11.5px] text-slate-500">{row.eta ? fmtDateTime(row.eta) : "—"}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operations"
        title="Relief Orders"
        description="Every supply request from the field, from raising through dispatch to confirmed delivery, coordinated across warehouses and vehicles."
        actions={<OrderForm disasters={disasters} suppliers={suppliers} onCreated={refresh} />}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={ClipboardList} label="Open orders" value={counts.pending + counts.assigned} hint="Awaiting dispatch" accent="text-warning" />
        <MiniStat icon={Truck} label="In transit" value={counts.in_transit} hint="On the road now" accent="text-info" />
        <MiniStat icon={CheckCircle2} label="Delivered" value={counts.delivered} hint="Confirmed at destination" accent="text-success" />
        <MiniStat icon={Clock} label="Delayed" value={counts.delayed} hint="Blocked by access or stock" accent="text-critical" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {["all", "pending", "assigned", "in_transit", "delivered", "delayed", "cancelled"].map((value) => (
          <button
            key={value}
            onClick={() => setStatusFilter(value)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-[11.5px] font-medium capitalize transition-colors",
              statusFilter === value
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
            )}
          >
            {value.replace("_", " ")}
            <span className="ml-1.5 font-mono text-[10.5px] text-slate-500">{counts[value] ?? 0}</span>
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        onRowClick={openOrder}
        searchKeys={["order_code", "disaster_name", "destination", "items_summary"]}
        searchPlaceholder="Search orders, incidents or destinations…"
        pageSize={9}
        emptyTitle="No orders in this stage"
        emptyMessage="Switch to another stage, or raise a new relief order."
      />

      <DetailDrawer
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.order_code || ""}
        subtitle={selected?.destination}
        badge={selected ? <StatusBadge value={selected.status} /> : null}
        footer={
          selected && FLOW[selected.status] ? (
            <div className="space-y-3">
              {selected.status === "pending" ? (
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">
                    Assign vehicle
                  </label>
                  <select className={selectClass} value={vehicleId} onChange={(event) => setVehicleId(event.target.value)}>
                    <option value="">Assign later</option>
                    {vehicles
                      .filter((vehicle) => vehicle.status === "available")
                      .map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>
                          {vehicle.registration} · {vehicle.type} · {fmtNumber(vehicle.capacity_kg)} kg
                        </option>
                      ))}
                  </select>
                </div>
              ) : null}
              <button
                onClick={() => advance(selected)}
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3.5 py-2.5 text-[12.5px] font-semibold text-primary-foreground transition-transform hover:scale-[1.01] disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                {NEXT_LABEL[selected.status]}
              </button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div>
              <DetailRow label="Incident" value={selected.disaster_name} />
              <DetailRow label="Priority" value={<StatusBadge value={selected.priority} />} />
              <DetailRow label="Supplier" value={selected.supplier_name || "Unassigned"} />
              <DetailRow label="Vehicle" value={selected.vehicle_registration || "Unassigned"} />
              <DetailRow label="Total units" value={fmtNumber(selected.total_units)} />
              <DetailRow label="ETA" value={selected.eta ? fmtDateTime(selected.eta) : "—"} />
              <DetailRow label="Delivered" value={selected.delivered_at ? fmtDateTime(selected.delivered_at) : "—"} />
              <DetailRow label="Requested by" value={selected.requested_by} />
              <DetailRow label="Planned by" value={selected.assigned_agent || "—"} />
            </div>

            {Array.isArray(selected.items) && selected.items.length ? (
              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">Load manifest</p>
                <div className="space-y-1.5">
                  {selected.items.map((item, index) => (
                    <div key={index} className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                      <span className="truncate text-[12px] text-slate-300">{item.name}</span>
                      <span className="ml-3 shrink-0 font-mono text-[11.5px] text-slate-400">
                        {fmtNumber(item.quantity)} {item.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {selected.notes ? (
              <p className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[12px] leading-relaxed text-slate-400">
                {selected.notes}
              </p>
            ) : null}
          </div>
        ) : null}
      </DetailDrawer>
    </div>
  );
}