import { cn } from "@/lib/utils";

export default function Panel({ title, subtitle, action, children, className, bodyClassName, icon: Icon }) {
  return (
    <section className={cn("panel overflow-hidden", className)}>
      {title ? (
        <header className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-4">
          <div className="flex min-w-0 items-start gap-2.5">
            {Icon ? <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={1.9} /> : null}
            <div className="min-w-0">
              <h2 className="text-sm font-semibold tracking-[-0.01em] text-slate-100">{title}</h2>
              {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
            </div>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}