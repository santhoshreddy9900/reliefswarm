import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const DOTS = [
  { cx: 14, cy: 14, d: 0.54 },
  { cx: 38, cy: 14, d: 0.36 },
  { cx: 62, cy: 14, d: 0.18 },
  { cx: 86, cy: 14, d: 0 },
  { cx: 38, cy: 38, d: 0.54 },
  { cx: 62, cy: 38, d: 0.36 },
  { cx: 86, cy: 38, d: 0.18 },
  { cx: 62, cy: 62, d: 0.54 },
  { cx: 86, cy: 62, d: 0.36 },
  { cx: 86, cy: 86, d: 0.54 },
];

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return { r: 40, g: 197, b: 232 };
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function fmt(value, decimals) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export default function StatCard({
  title,
  value = 0,
  prefix = "",
  suffix = "",
  decimals = 0,
  icon: Icon,
  details = [],
  accent = "#28C5E8",
  className,
  loading = false,
}) {
  const ref = useRef(null);
  const [revealed, setRevealed] = useState(false);
  const [display, setDisplay] = useState(0);

  const numeric = Number(value) || 0;
  const finalStr = `${prefix}${fmt(numeric, decimals)}${suffix}`;
  const len = finalStr.length;
  const cqw = Math.round(155 / Math.max(len, 3));
  const capRem = len <= 3 ? 5.5 : len <= 4 ? 5 : len <= 5 ? 4.3 : len <= 6 ? 3.7 : len <= 8 ? 3 : 2.4;
  const accentRgb = hexToRgb(accent);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      setDisplay(numeric);
      setRevealed(true);
      return;
    }

    let raf = 0;
    let started = false;

    const run = () => {
      started = true;
      setRevealed(true);
      const start = performance.now();
      const duration = 1300;
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        setDisplay(easeOut(progress) * numeric);
        if (progress < 1) raf = requestAnimationFrame(tick);
        else setDisplay(numeric);
      };
      raf = requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === "undefined") {
      run();
      return () => cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !started) {
            observer.disconnect();
            run();
          }
        });
      },
      { threshold: 0.25 }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [numeric]);

  return (
    <section ref={ref} className={cn("relative w-full", className)} style={{ containerType: "inline-size" }}>
      <div
        className="relative flex min-h-[188px] flex-col justify-between gap-7 overflow-hidden rounded-3xl border border-white/[0.06] p-6 transition-colors duration-300 hover:border-white/[0.12]"
        style={{
          backgroundColor: "hsl(var(--card))",
          backgroundImage: `radial-gradient(125% 125% at 100% 0%, rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.34) 0%, rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.12) 32%, rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0) 64%)`,
          boxShadow: "0 1px 2px rgba(0,0,0,0.3), 0 20px 44px -30px rgba(0,0,0,0.9)",
        }}
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-40 mix-blend-overlay"
          style={{
            maskImage:
              "radial-gradient(125% 125% at 100% 0%, black 0%, black 22%, transparent 72%)",
            WebkitMaskImage:
              "radial-gradient(125% 125% at 100% 0%, black 0%, black 22%, transparent 72%)",
          }}
          xmlns="http://www.w3.org/2000/svg"
        >
          <filter id={`grain-${title.replace(/\s+/g, "-")}`}>
            <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncR type="linear" slope="1.25" intercept="-0.12" />
              <feFuncG type="linear" slope="1.25" intercept="-0.12" />
              <feFuncB type="linear" slope="1.25" intercept="-0.12" />
            </feComponentTransfer>
          </filter>
          <rect width="100%" height="100%" filter={`url(#grain-${title.replace(/\s+/g, "-")})`} />
        </svg>

        <div className="relative flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon ? (
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06]"
                style={{ color: accent }}
              >
                <Icon className="h-4 w-4" strokeWidth={1.9} />
              </span>
            ) : null}
            <h3 className="truncate text-[13px] font-medium uppercase tracking-[0.13em] text-slate-400">
              {title}
            </h3>
          </div>

          <svg
            aria-hidden="true"
            className="shrink-0"
            style={{ width: "clamp(2.2rem, 14cqi, 3.4rem)", height: "clamp(2.2rem, 14cqi, 3.4rem)", fill: accent }}
            viewBox="0 0 100 100"
            xmlns="http://www.w3.org/2000/svg"
          >
            {DOTS.map((dot, i) => (
              <circle
                key={i}
                cx={dot.cx}
                cy={dot.cy}
                r="9"
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "center",
                  opacity: revealed ? 1 : 0.3,
                  transform: revealed ? "scale(1)" : "scale(0.82)",
                  transition: `opacity .5s cubic-bezier(.22,1,.36,1) ${dot.d}s, transform .5s cubic-bezier(.22,1,.36,1) ${dot.d}s`,
                }}
              />
            ))}
          </svg>
        </div>

        <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="flex items-start leading-none tracking-[-0.05em]">
            <span
              className="font-heading font-bold tabular-nums text-slate-50"
              style={{ fontSize: `clamp(1.9rem, ${cqw}cqi, ${capRem}rem)` }}
            >
              {prefix}
              {loading ? "—" : fmt(display, decimals)}
            </span>
            {suffix ? (
              <span
                className="ml-[0.12em] mt-[0.15em] font-heading font-semibold text-slate-300"
                style={{ fontSize: `clamp(0.85rem, ${Math.max(4, Math.round(cqw * 0.34))}cqi, ${(capRem * 0.32).toFixed(2)}rem)` }}
              >
                {suffix}
              </span>
            ) : null}
          </div>

          {details.length ? (
            <dl className="flex flex-wrap gap-x-7 gap-y-3">
              {details.map((detail) => (
                <div key={detail.label} className="min-w-0">
                  <dt className="mb-0.5 text-[11px] uppercase tracking-[0.08em] text-slate-500">
                    {detail.label}
                  </dt>
                  <dd className="text-sm font-medium text-slate-200">{detail.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  );
}