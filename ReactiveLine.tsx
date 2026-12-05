import { Fragment, useEffect, useRef } from "react";
import { cn } from "../utils/cn";
import { finePointer, useExperience } from "../lib/experience";

export interface Seg {
  t: string;
  italic?: boolean;
  accent?: boolean;
  /** no space between this segment and the next */
  join?: boolean;
}

/**
 * Typography that pays attention back: each letter's weight (the variable
 * font's wght axis) swells with the cursor's proximity and relaxes when it
 * leaves. Letters are individually addressable (`data-ch`) so entrances can
 * choreograph them too. Decorative only — the parent carries the accessible
 * text.
 */
export function ReactiveLine({
  segs,
  className,
  enabled = true,
  base = 300,
  peak = 780,
  radius = 240,
}: {
  segs: Seg[];
  className?: string;
  enabled?: boolean;
  base?: number;
  peak?: number;
  radius?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const { reduced } = useExperience();

  useEffect(() => {
    const root = ref.current;
    if (!root || !enabled || reduced || !finePointer()) return;
    const chars = Array.from(root.querySelectorAll<HTMLElement>("[data-ch]"));
    const cur = chars.map(() => base);
    let mx = -9999,
      my = -9999,
      raf = 0,
      visible = false,
      running = false;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    io.observe(root);
    const r2 = radius * radius;
    const tick = () => {
      // read, then write — one layout per frame
      const rects = chars.map((c) => c.getBoundingClientRect());
      let moving = false;
      for (let i = 0; i < chars.length; i++) {
        const r = rects[i];
        const dx = mx - (r.left + r.width / 2),
          dy = my - (r.top + r.height / 2);
        const target = base + (peak - base) * Math.exp(-(dx * dx + dy * dy) / r2);
        cur[i] += (target - cur[i]) * 0.14;
        if (Math.abs(target - cur[i]) > 1.5) moving = true;
        chars[i].style.fontWeight = cur[i].toFixed(0);
      }
      if (moving && visible) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const move = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!running && visible) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
      io.disconnect();
      chars.forEach((c) => (c.style.fontWeight = ""));
    };
  }, [enabled, reduced, base, peak, radius]);

  return (
    <span ref={ref} className={cn("block", className)} aria-hidden="true">
      {segs.map((s, si) => {
        const words = s.t.split(" ");
        return (
          <Fragment key={si}>
            {words.map((word, wi) => (
              <Fragment key={wi}>
                <span className={cn("inline-block whitespace-nowrap", s.italic && "italic", s.accent && "text-accent")}>
                  {[...word].map((ch, ci) => (
                    <span data-ch className="inline-block will-change-transform" key={ci}>
                      {ch}
                    </span>
                  ))}
                </span>
                {wi < words.length - 1 || (si < segs.length - 1 && !s.join) ? " " : ""}
              </Fragment>
            ))}
          </Fragment>
        );
      })}
    </span>
  );
}
