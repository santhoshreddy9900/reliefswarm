import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { fmtCompact, timeAgo } from "@/lib/format";

export default function IncidentTable({ incidents }) {
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[620px] border-collapse text-left">
        <thead>
          <tr className="border-b border-white/[0.06] text-[10.5px] uppercase tracking-[0.12em] text-slate-500">
            <th className="px-5 py-2.5 font-medium">Incident</th>
            <th className="px-3 py-2.5 font-medium">Type</th>
            <th className="px-3 py-2.5 font-medium">Severity</th>
            <th className="px-3 py-2.5 text-right font-medium">Affected</th>
            <th className="px-3 py-2.5 font-medium">Status</th>
            <th className="px-5 py-2.5 text-right font-medium">Reported</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr
              key={incident.id}
              className="group border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.025]"
            >
              <td className="px-5 py-3">
                <Link
                  to="/disasters"
                  className="flex items-center gap-1.5 text-[13px] font-medium text-slate-100 transition-colors group-hover:text-primary"
                >
                  {incident.name}
                  <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
                <p className="mt-0.5 text-[11px] text-slate-500">{incident.district}</p>
              </td>
              <td className="px-3 py-3 text-[12px] capitalize text-slate-400">{incident.type}</td>
              <td className="px-3 py-3">
                <StatusBadge value={incident.severity} />
              </td>
              <td className="px-3 py-3 text-right font-mono text-[12px] text-slate-300">
                {fmtCompact(incident.affected_population)}
              </td>
              <td className="px-3 py-3">
                <StatusBadge value={incident.status} />
              </td>
              <td className="px-5 py-3 text-right text-[11.5px] text-slate-500">
                {timeAgo(incident.reported_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}