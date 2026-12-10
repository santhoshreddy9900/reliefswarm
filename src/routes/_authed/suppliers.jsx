import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Phone, Mail, MapPin, Clock, Search, Package } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import MiniStat from "@/components/common/MiniStat";
import DetailDrawer, { DetailRow } from "@/components/common/DetailDrawer";
import StatusBadge from "@/components/common/StatusBadge";
import useCollection from "@/hooks/useCollection";
import { fmtCompact } from "@/lib/format";
import { inputClass, selectClass } from "@/lib/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/suppliers")({
  component: SuppliersPage,
  head: () => ({ meta: [{ title: "Suppliers — ReliefSwarm" }] }),
});

const CATEGORIES = ["food", "water", "medical", "shelter", "logistics", "fuel", "equipment"];

function ReliabilityRing({ score = 0 }) {
  const tone = score >= 90 ? "#22C58B" : score >= 75 ? "#28C5E8" : "#F5A623";
  return (
    <div className="flex items-center gap-2">
      <span className="relative flex h-9 w-9 items-center justify-center">
        <svg viewBox="0 0 36 36" className="absolute h-9 w-9 -rotate-90">
          <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke={tone}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${(score / 100) * 94.2} 94.2`}
          />
        </svg>
        <span className="relative font-mono text-[10.5px] text-slate-200">{Math.round(score)}</span>
      </span>
      <span className="text-[10.5px] leading-tight text-slate-500">
        Reliability
        <br />
        score
      </span>
    </div>
  );
}

function SuppliersPage() {
  const { items: suppliers, loading } = useCollection("Supplier", {}, { sort: "name" });
  const { items: supplyItems } = useCollection("SupplyItem", {}, { sort: "-quantity_available" });
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(
    () =>
      suppliers.filter((supplier) => {
        const matchesCategory = category === "all" || supplier.category === category;
        const matchesQuery =
          !query.trim() ||
          [supplier.name, supplier.city, supplier.contact_name]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(query.trim().toLowerCase()));
        return matchesCategory && matchesQuery;
      }),
    [suppliers, query, category]
  );

  const itemsFor = (supplier) => supplyItems.filter((item) => item.supplier_id === supplier.id);
  const stockValue = (supplier) =>
    itemsFor(supplier).reduce((sum, item) => sum + (item.quantity_available || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resources"
        title="Supplier Network"
        description="Partner warehouses and depots feeding the relief pipeline, ranked by fulfilment reliability and dispatch lead time."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={Building2} label="Partners" value={suppliers.length} hint="Registered suppliers" />
        <MiniStat
          icon={Package}
          label="Active partners"
          value={suppliers.filter((supplier) => supplier.status === "active").length}
          hint="Cleared for dispatch"
          accent="text-success"
        />
        <MiniStat
          icon={Clock}
          label="Avg. lead time"
          value={`${Math.round(
            suppliers.reduce((sum, supplier) => sum + (supplier.lead_time_hours || 0), 0) / Math.max(suppliers.length, 1)
          )}h`}
          hint="Warehouse to staging"
          accent="text-info"
        />
        <MiniStat
          icon={Package}
          label="Units held"
          value={fmtCompact(supplyItems.reduce((sum, item) => sum + (item.quantity_available || 0), 0))}
          hint="Across the network"
          accent="text-warning"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-[320px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search suppliers or cities…"
            className={cn(inputClass, "pl-9")}
          />
        </div>
        <select className={cn(selectClass, "sm:max-w-[180px]")} value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="all">All categories</option>
          {CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-[196px] animate-pulse rounded-2xl border border-white/[0.06] bg-card" />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((supplier) => (
            <button
              key={supplier.id}
              onClick={() => setSelected(supplier)}
              className="group flex flex-col rounded-2xl border border-white/[0.06] bg-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.14] hover:shadow-[0_20px_44px_-30px_rgba(0,0,0,0.9)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-heading text-[14px] font-semibold text-slate-50">{supplier.name}</p>
                  <p className="mt-1 flex items-center gap-1 text-[11.5px] text-slate-500">
                    <MapPin className="h-3 w-3" />
                    {supplier.city}
                  </p>
                </div>
                <StatusBadge value={supplier.status} />
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[10.5px] uppercase tracking-[0.08em] text-slate-400">
                  {supplier.category}
                </span>
                <ReliabilityRing score={supplier.reliability_score} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.08em] text-slate-500">Lead time</p>
                  <p className="mt-0.5 text-[12.5px] font-medium text-slate-200">{supplier.lead_time_hours ?? "—"}h</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.08em] text-slate-500">Units held</p>
                  <p className="mt-0.5 text-[12.5px] font-medium text-slate-200">{fmtCompact(stockValue(supplier))}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[0.06] bg-card px-6 py-16 text-center">
          <p className="text-[13px] font-medium text-slate-200">No suppliers match this search</p>
          <p className="mt-1 text-[12px] text-slate-500">Try a different category or clear the search.</p>
        </div>
      )}

      <DetailDrawer
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.name || ""}
        subtitle={selected?.address}
        badge={selected ? <StatusBadge value={selected.status} /> : null}
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${selected.phone}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] px-3 py-2 text-[12px] text-slate-200 hover:bg-white/[0.06]"
              >
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                {selected.phone}
              </a>
              <a
                href={`mailto:${selected.email}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] px-3 py-2 text-[12px] text-slate-200 hover:bg-white/[0.06]"
              >
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                Email
              </a>
            </div>

            <div>
              <DetailRow label="Contact" value={selected.contact_name} />
              <DetailRow label="Category" value={selected.category} />
              <DetailRow label="City" value={selected.city} />
              <DetailRow label="Reliability" value={`${selected.reliability_score ?? "—"} / 100`} />
              <DetailRow label="Lead time" value={`${selected.lead_time_hours ?? "—"} hours`} />
              <DetailRow label="Coordinates" value={`${selected.lat?.toFixed(4)}, ${selected.lng?.toFixed(4)}`} mono />
            </div>

            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">
                Stock held ({itemsFor(selected).length} SKUs)
              </p>
              <div className="space-y-1.5">
                {itemsFor(selected).length ? (
                  itemsFor(selected)
                    .slice(0, 6)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2"
                      >
                        <span className="truncate text-[12px] text-slate-300">{item.name}</span>
                        <span className="ml-3 shrink-0 font-mono text-[11.5px] text-slate-400">
                          {fmtCompact(item.quantity_available)} {item.unit}
                        </span>
                      </div>
                    ))
                ) : (
                  <p className="text-[12px] text-slate-500">No stock lines recorded for this partner.</p>
                )}
              </div>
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