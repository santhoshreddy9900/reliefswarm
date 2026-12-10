import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { TriangleAlert, Users, Tent, Activity, Sparkles, MapPin } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/common/PageHeader";
import MiniStat from "@/components/common/MiniStat";
import DataTable from "@/components/common/DataTable";
import DetailDrawer, { DetailRow } from "@/components/common/DetailDrawer";
import StatusBadge from "@/components/common/StatusBadge";
import DisasterForm from "@/components/disasters/DisasterForm";
import useCollection from "@/hooks/useCollection";
import { fmtCompact, fmtDateTime, fmtNumber, timeAgo } from "@/lib/format";
import { selectClass, primaryButton } from "@/lib/ui";

export const Route = createFileRoute("/_authed/disasters")({
  component: DisastersPage,
  head: () => ({ meta: [{ title: "Disaster Management — ReliefSwarm" }] }),
});

function DisastersPage() {
  const { items, loading, refresh } = useCollection("Disaster", {}, { sort: "-reported_at" });
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          (severity === "all" || item.severity === severity) && (status === "all" || item.status === status)
      ),
    [items, severity, status]
  );

  const totals = useMemo(
    () => ({
      active: items.filter((item) => ["active", "escalating"].includes(item.status)).length,
      critical: items.filter((item) => item.severity === "critical").length,
      affected: items.reduce((sum, item) => sum + (item.affected_population || 0), 0),
      shelters: items.reduce((sum, item) => sum + (item.shelters_open || 0), 0),
    }),
    [items]
  );

  const changeStatus = async (nextStatus) => {
    if (!selected) return;
    setUpdating(true);
    try {
      await base44.entities.Disaster.update(selected.id, { status: nextStatus });
      setSelected({ ...selected, status: nextStatus });
      toast.success(`Incident marked ${nextStatus}`);
      refresh();
    } catch (error) {
      toast.error(error?.message || "Could not update the incident");
    } finally {
      setUpdating(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Incident",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-100">{row.name}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">{row.district}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (row) => <span className="capitalize text-slate-400">{String(row.type).replace(/_/g, " ")}</span>,
    },
    { key: "severity", header: "Severity", render: (row) => <StatusBadge value={row.severity} /> },
    {
      key: "affected_population",
      header: "Affected",
      align: "right",
      render: (row) => <span className="font-mono">{fmtCompact(row.affected_population)}</span>,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "reported_at",
      header: "Reported",
      align: "right",
      render: (row) => <span className="text-[11.5px] text-slate-500">{timeAgo(row.reported_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operations"
        title="Disaster Management"
        description="Every reported emergency in the operating area, with severity assessment, population impact and current containment status."
        actions={<DisasterForm onCreated={refresh} />}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={Activity} label="Active incidents" value={totals.active} hint="Escalating or in response" accent="text-critical" />
        <MiniStat icon={TriangleAlert} label="Critical severity" value={totals.critical} hint="Immediate command attention" accent="text-warning" />
        <MiniStat icon={Users} label="People affected" value={fmtCompact(totals.affected)} hint="Across all open incidents" accent="text-info" />
        <MiniStat icon={Tent} label="Shelters open" value={totals.shelters} hint="Relief camps reporting" accent="text-success" />
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        onRowClick={setSelected}
        searchKeys={["name", "district", "type"]}
        searchPlaceholder="Search incidents or districts…"
        pageSize={8}
        emptyTitle="No incidents match these filters"
        emptyMessage="Adjust the severity or status filter, or report a new incident."
        toolbar={
          <>
            <select className={selectClass} value={severity} onChange={(event) => setSeverity(event.target.value)}>
              <option value="all">All severities</option>
              {["critical", "high", "moderate", "low"].map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
            <select className={selectClass} value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              {["active", "escalating", "monitoring", "contained", "resolved"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </>
        }
      />

      <DetailDrawer
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.name || ""}
        subtitle={selected?.district}
        badge={selected ? <StatusBadge value={selected.severity} /> : null}
        footer={
          selected ? (
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/command-centre" search={{ disaster: selected.id }} className={primaryButton}>
                <Sparkles className="h-4 w-4" />
                Run swarm on this incident
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] px-3 py-2 text-[12.5px] text-slate-300 hover:bg-white/[0.06]"
              >
                <MapPin className="h-4 w-4" />
                Map
              </Link>
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <p className="text-[12.5px] leading-relaxed text-slate-300">{selected.description || "No situation summary recorded."}</p>

            <div>
              <DetailRow label="Type" value={String(selected.type).replace(/_/g, " ")} />
              <DetailRow label="Status" value={<StatusBadge value={selected.status} />} />
              <DetailRow label="Affected" value={fmtNumber(selected.affected_population)} />
              <DetailRow label="Evacuated" value={fmtNumber(selected.evacuated)} />
              <DetailRow label="Shelters" value={selected.shelters_open} />
              <DetailRow label="Affected radius" value={`${selected.area_radius_km ?? "—"} km`} />
              <DetailRow label="Coordinates" value={`${selected.lat?.toFixed(4)}, ${selected.lng?.toFixed(4)}`} mono />
              <DetailRow label="Source" value={selected.source} />
              <DetailRow label="Reported" value={fmtDateTime(selected.reported_at)} />
            </div>

            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-slate-500">Update status</p>
              <div className="flex flex-wrap gap-1.5">
                {["active", "escalating", "monitoring", "contained", "resolved"].map((value) => (
                  <button
                    key={value}
                    disabled={updating || selected.status === value}
                    onClick={() => changeStatus(value)}
                    className="rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[11.5px] capitalize text-slate-300 transition-colors hover:bg-white/[0.06] disabled:opacity-40"
                  >
                    {value}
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