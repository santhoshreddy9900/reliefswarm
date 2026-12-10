import { Suspense, lazy, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { Layers, X, TriangleAlert, Building2, Truck, ClipboardList, Route as RouteIcon } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import useCollection from "@/hooks/useCollection";
import { fmtCompact, fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const EmergencyMap = lazy(() => import("@/components/map/EmergencyMap"));

export const Route = createFileRoute("/_authed/map")({
  component: MapPage,
  head: () => ({ meta: [{ title: "Live Emergency Map — ReliefSwarm" }] }),
});

const LAYERS = [
  { key: "disasters", label: "Incidents", color: "#F04452" },
  { key: "suppliers", label: "Warehouses", color: "#4389FF" },
  { key: "vehicles", label: "Vehicles", color: "#22C58B" },
  { key: "orders", label: "Destinations", color: "#F5A623" },
  { key: "roads", label: "Blocked roads", color: "#F04452" },
  { key: "routes", label: "Delivery routes", color: "#28C5E8" },
];

const KIND_META = {
  disaster: { label: "Incident", icon: TriangleAlert },
  supplier: { label: "Warehouse", icon: Building2 },
  vehicle: { label: "Vehicle", icon: Truck },
  order: { label: "Relief order", icon: ClipboardList },
  road: { label: "Road status", icon: RouteIcon },
};

function MapPage() {
  const { items: disasters } = useCollection("Disaster", {}, { sort: "-reported_at" });
  const { items: suppliers } = useCollection("Supplier", {}, { sort: "name" });
  const { items: vehicles } = useCollection("Vehicle", {}, { sort: "registration" });
  const { items: orders } = useCollection("ReliefOrder", {}, { sort: "-created_date" });
  const { items: roads } = useCollection("BlockedRoad", {}, { sort: "-reported_at" });

  const [layers, setLayers] = useState({
    disasters: true,
    suppliers: true,
    vehicles: true,
    orders: true,
    roads: true,
    routes: true,
  });
  const [selection, setSelection] = useState(null);
  const [layersOpen, setLayersOpen] = useState(false);

  const toggle = (key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  const selected = selection?.data;
  const meta = selection ? KIND_META[selection.kind] : null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations"
        title="Live Emergency Map"
        description="Incidents, partner warehouses, active vehicles and delivery destinations on one operational canvas, with live route overlays around blocked corridors."
        actions={
          <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2">
            <span className="relative flex h-1.5 w-1.5 text-success live-dot">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
            </span>
            <span className="text-[11.5px] text-slate-300">
              {disasters.length} incidents · {vehicles.length} vehicles · {roads.filter((road) => road.status === "blocked").length} road closures
            </span>
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
        <div className="relative h-[560px] overflow-hidden rounded-2xl border border-white/[0.08] xl:h-[calc(100vh-250px)]">
          <ClientOnly fallback={<div className="flex h-full items-center justify-center bg-card text-[12.5px] text-slate-500">Loading map…</div>}>
            <Suspense
              fallback={<div className="flex h-full items-center justify-center bg-card text-[12.5px] text-slate-500">Loading map…</div>}
            >
              <EmergencyMap
                disasters={disasters}
                suppliers={suppliers}
                vehicles={vehicles}
                orders={orders}
                roads={roads}
                layers={layers}
                onSelect={setSelection}
              />
            </Suspense>
          </ClientOnly>

          <div className="pointer-events-none absolute inset-x-0 top-0 z-[600] flex justify-end p-3">
            <div className="pointer-events-auto">
              <button
                onClick={() => setLayersOpen((open) => !open)}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-[hsl(218_39%_14%)]/95 px-3 py-2 text-[11.5px] font-medium text-slate-200 backdrop-blur"
              >
                <Layers className="h-3.5 w-3.5 text-primary" />
                Layers
              </button>
              {layersOpen ? (
                <div className="mt-2 w-[196px] rounded-xl border border-white/10 bg-[hsl(218_39%_14%)]/95 p-2 backdrop-blur">
                  {LAYERS.map((layer) => (
                    <button
                      key={layer.key}
                      onClick={() => toggle(layer.key)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[11.5px] text-slate-300 transition-colors hover:bg-white/[0.06]"
                    >
                      <span
                        className={cn(
                          "flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border",
                          layers[layer.key] ? "border-transparent" : "border-white/20"
                        )}
                        style={{ background: layers[layer.key] ? layer.color : "transparent" }}
                      />
                      {layer.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 z-[600] rounded-xl border border-white/10 bg-[hsl(218_39%_14%)]/92 px-3 py-2.5 backdrop-blur">
            <p className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">Legend</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {LAYERS.slice(0, 5).map((layer) => (
                <div key={layer.key} className="flex items-center gap-1.5 text-[10.5px] text-slate-300">
                  <span className="h-2 w-2 rounded-full" style={{ background: layer.color }} />
                  {layer.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          {selected && meta ? (
            <div className="panel p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <meta.icon className="h-4 w-4 text-primary" />
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">{meta.label}</p>
                </div>
                <button onClick={() => setSelection(null)} className="text-slate-500 transition-colors hover:text-slate-200">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h3 className="mt-3 font-heading text-[15px] font-semibold text-slate-50">
                {selected.name || selected.registration || selected.order_code || selected.road_name}
              </h3>

              <div className="mt-3 space-y-2 text-[12px] text-slate-400">
                {selection.kind === "disaster" ? (
                  <>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={selected.severity} />
                      <StatusBadge value={selected.status} />
                    </div>
                    <p>{selected.description}</p>
                    <p className="text-slate-500">
                      {selected.district} · {fmtCompact(selected.affected_population)} affected · {selected.shelters_open} shelters
                    </p>
                  </>
                ) : null}

                {selection.kind === "supplier" ? (
                  <>
                    <p className="capitalize">{selected.category} · {selected.city}</p>
                    <p className="text-slate-500">
                      Reliability {selected.reliability_score}/100 · lead {selected.lead_time_hours}h
                    </p>
                    <p className="text-slate-500">{selected.phone}</p>
                  </>
                ) : null}

                {selection.kind === "vehicle" ? (
                  <>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={selected.status} />
                      <span className="text-slate-500">{selected.type}</span>
                    </div>
                    <p>{selected.driver_name} · {selected.depot}</p>
                    <p className="text-slate-500">{fmtCompact(selected.capacity_kg)} kg capacity</p>
                  </>
                ) : null}

                {selection.kind === "order" ? (
                  <>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={selected.priority} />
                      <StatusBadge value={selected.status} />
                    </div>
                    <p>{selected.destination}</p>
                    <p className="text-slate-500">{selected.items_summary} · {fmtCompact(selected.total_units)} units</p>
                    <p className="text-slate-500">ETA {selected.eta ? fmtDateTime(selected.eta) : "—"}</p>
                  </>
                ) : null}

                {selection.kind === "road" ? (
                  <>
                    <StatusBadge value={selected.status} />
                    <p>{selected.reason}</p>
                    <p className="text-slate-500">Detour: {selected.alternate_route}</p>
                  </>
                ) : null}
              </div>

              <p className="mt-4 border-t border-white/[0.06] pt-3 font-mono text-[10.5px] text-slate-600">
                {selected.lat?.toFixed(4)}, {selected.lng?.toFixed(4)}
              </p>
            </div>
          ) : null}

          <div className="panel overflow-hidden">
            <div className="border-b border-white/[0.06] px-5 py-3.5">
              <h3 className="text-[13px] font-semibold text-slate-100">Active incidents</h3>
              <p className="mt-0.5 text-[11px] text-slate-500">Tap an incident to locate it</p>
            </div>
            <div className="max-h-[280px] overflow-y-auto">
              {disasters.map((disaster) => (
                <button
                  key={disaster.id}
                  onClick={() => setSelection({ kind: "disaster", data: disaster })}
                  className="flex w-full items-center gap-3 border-b border-white/[0.04] px-5 py-3 text-left transition-colors last:border-0 hover:bg-white/[0.03]"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      background:
                        disaster.severity === "critical"
                          ? "#F04452"
                          : disaster.severity === "high"
                            ? "#F5A623"
                            : disaster.severity === "moderate"
                              ? "#4389FF"
                              : "#22C58B",
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium text-slate-200">{disaster.name}</p>
                    <p className="text-[10.5px] text-slate-500">
                      {disaster.district} · {fmtCompact(disaster.affected_population)} affected
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="panel p-5">
            <h3 className="text-[13px] font-semibold text-slate-100">Road closures</h3>
            <div className="mt-3 space-y-2">
              {roads.filter((road) => road.status === "blocked").length ? (
                roads
                  .filter((road) => road.status === "blocked")
                  .map((road) => (
                    <div key={road.id} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-critical" />
                      <div className="min-w-0">
                        <p className="truncate text-[11.5px] text-slate-300">{road.road_name}</p>
                        <p className="text-[10.5px] text-slate-500">{road.alternate_route}</p>
                      </div>
                    </div>
                  ))
              ) : (
                <p className="text-[11.5px] text-slate-500">All corridors passable.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}