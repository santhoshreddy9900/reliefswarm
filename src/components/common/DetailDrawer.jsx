import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export default function DetailDrawer({ open, onOpenChange, title, subtitle, badge, children, footer }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-white/[0.08] bg-popover p-0 sm:max-w-[460px]"
      >
        <SheetHeader className="border-b border-white/[0.07] px-5 py-4 text-left">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <SheetTitle className="truncate font-heading text-[15px] font-semibold text-slate-50">
                {title}
              </SheetTitle>
              {subtitle ? <p className="mt-1 text-[12px] text-slate-500">{subtitle}</p> : null}
            </div>
            {badge}
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer ? (
          <div className={cn("border-t border-white/[0.07] px-5 py-4")}>{footer}</div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

export function DetailRow({ label, value, mono }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.05] py-2.5 last:border-0">
      <span className="text-[11.5px] uppercase tracking-[0.06em] text-slate-500">{label}</span>
      <span className={cn("text-right text-[12.5px] font-medium text-slate-200", mono && "font-mono")}>
        {value ?? "—"}
      </span>
    </div>
  );
}