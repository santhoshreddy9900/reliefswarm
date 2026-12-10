import { cn } from "@/lib/utils";

const TONES = {
  critical: "border-[hsl(var(--critical)/0.35)] bg-[hsl(var(--critical)/0.12)] text-[hsl(var(--critical))]",
  high: "border-[hsl(var(--warning)/0.35)] bg-[hsl(var(--warning)/0.12)] text-[hsl(var(--warning))]",
  medium: "border-[hsl(var(--info)/0.35)] bg-[hsl(var(--info)/0.12)] text-[hsl(var(--info))]",
  low: "border-[hsl(var(--success)/0.35)] bg-[hsl(var(--success)/0.12)] text-[hsl(var(--success))]",
  info: "border-white/10 bg-white/[0.06] text-slate-300",
  neutral: "border-white/10 bg-white/[0.04] text-slate-400",
};

const MAP = {
  critical: "critical",
  high: "high",
  severe: "critical",
  moderate: "medium",
  medium: "medium",
  low: "low",
  minor: "low",
  active: "critical",
  escalating: "high",
  monitoring: "medium",
  contained: "low",
  resolved: "low",
  closed: "neutral",
  pending: "high",
  approved: "medium",
  assigned: "medium",
  in_transit: "medium",
  "in transit": "medium",
  dispatched: "medium",
  delivered: "low",
  completed: "low",
  fulfilled: "low",
  delayed: "critical",
  failed: "critical",
  cancelled: "neutral",
  available: "low",
  idle: "low",
  en_route: "medium",
  "en route": "medium",
  maintenance: "high",
  offline: "neutral",
  blocked: "critical",
  open: "high",
  cleared: "low",
  running: "medium",
  queued: "neutral",
  success: "low",
  error: "critical",
};

export function toneFor(value) {
  const key = String(value || "").toLowerCase();
  return MAP[key] || "neutral";
}

export default function StatusBadge({ value, label, tone, className, dot = true }) {
  const resolved = tone || toneFor(value);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize",
        TONES[resolved] || TONES.neutral,
        className
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : null}
      {label || String(value || "—").replace(/_/g, " ")}
    </span>
  );
}