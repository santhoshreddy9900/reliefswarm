import { cn } from "@/lib/utils";

export default function MiniStat({ icon: Icon, label, value, hint, accent = "text-primary" }) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-card px-4 py-3.5">
      <div className="flex items-center gap-2">
        {Icon ? <Icon className={cn("h-3.5 w-3.5", accent)} strokeWidth={2} /> : null}
        <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-slate-500">{label}</p>
      </div>
      <p className="mt-2 font-heading text-xl font-semibold tracking-[-0.02em] text-slate-50">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p> : null}
    </div>
  );
}