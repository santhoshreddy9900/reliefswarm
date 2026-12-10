import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import { CheckCircle2, Loader2, CircleDashed } from "lucide-react";

const STATUS_STYLES = {
  completed: { icon: CheckCircle2, className: "text-success" },
  running: { icon: Loader2, className: "text-primary animate-spin" },
  queued: { icon: CircleDashed, className: "text-slate-500" },
};

export default function AgentFeed({ runs }) {
  return (
    <ol className="space-y-4">
      {runs.map((run) => {
        const style = STATUS_STYLES[run.status] || STATUS_STYLES.queued;
        const Icon = style.icon;
        return (
          <li key={run.id} className="relative flex gap-3">
            <div className="flex flex-col items-center">
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", style.className)} strokeWidth={2} />
              <span className="mt-1 w-px flex-1 bg-white/[0.07]" />
            </div>
            <div className="min-w-0 pb-1">
              <div className="flex items-center gap-2">
                <p className="text-[12.5px] font-medium text-slate-200">{run.agent}</p>
                <span className="text-[10px] uppercase tracking-[0.1em] text-slate-600">
                  {run.stage}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-slate-500">
                {run.summary}
              </p>
              <p className="mt-1 text-[10.5px] text-slate-600">{timeAgo(run.created_at)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}