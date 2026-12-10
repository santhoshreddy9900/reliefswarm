import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Package, Boxes, TriangleAlert, Bookmark, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/common/PageHeader";
import MiniStat from "@/components/common/MiniStat";
import DataTable from "@/components/common/DataTable";
import DetailDrawer, { DetailRow } from "@/components/common/DetailDrawer";
import StatusBadge from "@/components/common/StatusBadge";
import useCollection from "@/hooks/useCollection";
import { fmtCompact, fmtDate, fmtNumber } from "@/lib/format";
import { inputClass, selectClass, primaryButton, labelClass } from "@/lib/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/inventory")({
  component: InventoryPage,
  head: () => ({ meta: [{ title: "Supply Inventory — ReliefSwarm" }] }),
});

const CATEGORIES = ["food", "water", "medical", "shelter", "fuel", "equipment"];

function stockState(item) {
  if (item.quantity_available <= 0) return "critical";
  if (item.quantity_available <= item.reorder_level) return "high";
  if (item.quantity_available <= item.reorder_level * 1.3) return "moderate";
  return "low";
}

function StockBar({ item }) {
  const ratio = Math.min(1, item.quantity_available / Math.max(item.reorder_level * 2, 1));
  const tone = stockState(item);
  const color =
    tone === "critical" ? "bg-critical" : tone === "high" ? "bg-warning" : tone === "moderate" ? "bg-info" : "bg-success";
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="font-mono text-[12px] text-slate-200">{fmtNumber(item.quantity_available)}</span>
      <span className="h-1 w-14 overflow-hidden rounded-full bg-white/[0.07]">
        <span className={cn("block h-full rounded-full", color)} style={{ width: `${Math.max(6, ratio * 100)}%` }} />
      </span>
    </div>
  );
}

function InventoryPage() {
  const { items, loading, refresh } = useCollection("SupplyItem", {}, { sort: "-quantity_available" });
  const [category, setCategory] = useState("all");
  const [lowOnly, setLowOnly] = useState(false);
  const [selected, setSelected] = useState(null);
  const [adjust, setAdjust] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchesCategory = category === "all" || item.category === category;
        const isLow = item.quantity_available <= item.reorder_level;
        return matchesCategory && (!lowOnly || isLow);
      }),
    [items, category, lowOnly]
  );

  const totals = useMemo(
    () => ({
      units: items.reduce((sum, item) => sum + (item.quantity_available || 0), 0),
      skus: items.length,
      low: items.filter((item) => item.quantity_available <= item.reorder_level).length,
      reserved: items.reduce((sum, item) => sum + (item.quantity_reserved || 0), 0),
    }),
    [items]
  );

  const openItem = (item) => {
    setSelected(item);
    setAdjust(String(item.quantity_available));
  };

  const saveStock = async () => {
    if (!selected) return;
    const next = Number(adjust);
    if (Number.isNaN(next) || next < 0) {
      toast.error("Enter a valid stock quantity");
      return;
    }
    setSaving(true);
    try {
      await base44.entities.SupplyItem.update(selected.id, { quantity_available: next });
      setSelected({ ...selected, quantity_available: next });
      toast.success("Stock level updated");
      refresh();
    } catch (error) {
      toast.error(error?.message || "Could not update stock");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Item",
      render: (row) => (
        <div>
          <p className="font-medium text-slate-100">{row.name}</p>
          <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.08em] text-slate-500">{row.sku}</p>
        </div>
      ),
    },
    { key: "category", header: "Category", render: (row) => <span className="capitalize text-slate-400">{row.category}</span> },
    { key: "warehouse", header: "Warehouse", render: (row) => <span className="text-[12px] text-slate-400">{row.warehouse}</span> },
    { key: "quantity_available", header: "Available", align: "right", render: (row) => <StockBar item={row} /> },
    {
      key: "quantity_reserved",
      header: "Reserved",
      align: "right",
      render: (row) => <span className="font-mono text-[12px] text-slate-400">{fmtNumber(row.quantity_reserved)}</span>,
    },
    { key: "reorder_level", header: "Reorder at", align: "right", render: (row) => <span className="font-mono text-[12px] text-slate-500">{fmtNumber(row.reorder_level)}</span> },
    { key: "state", header: "State", render: (row) => <StatusBadge value={stockState(row) === "low" ? "available" : stockState(row)} label={stockState(row) === "low" ? "Healthy" : stockState(row) === "moderate" ? "Watch" : stockState(row) === "high" ? "Low stock" : "Out of stock"} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resources"
        title="Supply Inventory"
        description="Live relief stock across every partner warehouse, with reorder thresholds and reservations committed to open orders."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={Boxes} label="Units available" value={fmtCompact(totals.units)} hint="Across all categories" />
        <MiniStat icon={Package} label="Active SKUs" value={totals.skus} hint="Tracked line items" accent="text-info" />
        <MiniStat icon={TriangleAlert} label="Below reorder" value={totals.low} hint="Replenishment required" accent="text-warning" />
        <MiniStat icon={Bookmark} label="Units reserved" value={fmtCompact(totals.reserved)} hint="Committed to open orders" accent="text-success" />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        onRowClick={openItem}
        searchKeys={["name", "sku", "warehouse", "category"]}
        searchPlaceholder="Search items, SKUs or warehouses…"
        pageSize={10}
        emptyTitle="No stock matches these filters"
        emptyMessage="Try another category, or clear the low-stock filter."
        toolbar={
          <>
            <select className={selectClass} value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              {CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <button
              onClick={() => setLowOnly((value) => !value)}
              className={cn(
                "h-9 rounded-lg border px-3 text-[12px] font-medium transition-colors",
                lowOnly
                  ? "border-warning/40 bg-warning/10 text-warning"
                  : "border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.06]"
              )}
            >
              Low stock only
            </button>
          </>
        }
      />

      <DetailDrawer
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.name || ""}
        subtitle={selected ? `${selected.warehouse} · ${selected.category}` : ""}
        badge={selected ? <StatusBadge value={stockState(selected) === "low" ? "available" : stockState(selected)} label={stockState(selected) === "low" ? "Healthy" : "Attention"} /> : null}
        footer={
          selected ? (
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className={labelClass}>Set available quantity</label>
                <input className={inputClass} type="number" min="0" value={adjust} onChange={(event) => setAdjust(event.target.value)} />
              </div>
              <button onClick={saveStock} disabled={saving} className={primaryButton}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save
              </button>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div>
              <DetailRow label="SKU" value={selected.sku} mono />
              <DetailRow label="Category" value={selected.category} />
              <DetailRow label="Available" value={`${fmtNumber(selected.quantity_available)} ${selected.unit || "units"}`} />
              <DetailRow label="Reserved" value={fmtNumber(selected.quantity_reserved)} />
              <DetailRow label="Reorder level" value={fmtNumber(selected.reorder_level)} />
              <DetailRow label="Unit cost" value={`₹${fmtNumber(selected.unit_cost)}`} />
              <DetailRow label="Warehouse" value={selected.warehouse} />
              <DetailRow label="Expiry" value={selected.expiry_date ? fmtDate(selected.expiry_date) : "—"} />
            </div>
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