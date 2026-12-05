import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { cn } from "../utils/cn";
import { finePointer, useExperience } from "../lib/experience";

/** The NeuroOrigins mark: an orbit and its off-centre nucleus. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("h-7 w-7", className)} aria-hidden="true">
      <circle cx="16" cy="16" r="12.4" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="20.6" cy="11.8" r="3" fill="var(--accent)" />
    </svg>
  );
}

export function Arrow({ className, dir = "right" }: { className?: string; dir?: "right" | "down" | "up" }) {
  const rot = dir === "down" ? "rotate(90 8 8)" : dir === "up" ? "rotate(-90 8 8)" : undefined;
  return (
    <svg viewBox="0 0 16 16" className={cn("h-3.5 w-3.5", className)} aria-hidden="true">
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" strokeWidth="1.3" transform={rot} />
    </svg>
  );
}

export function ChapterLabel({ no, children, className }: { no: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("label flex items-center gap-3", className)} data-reveal="fade">
      <span className="text-accent">{no}</span>
      <span className="h-px w-10 bg-bone/30" />
      <span>{children}</span>
    </div>
  );
}

/** Pulls its child toward the cursor, and lets it spring back. */
export function Magnetic({
  children,
  strength = 0.35,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const { reduced } = useExperience();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !finePointer()) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.9, ease: "elastic.out(1, 0.45)" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.9, ease: "elastic.out(1, 0.45)" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2 - Number(gsap.getProperty(el, "x"));
      const cy = r.top + r.height / 2 - Number(gsap.getProperty(el, "y"));
      xTo((e.clientX - cx) * strength);
      yTo((e.clientY - cy) * strength);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [strength, reduced]);
  return (
    <span ref={ref} className={cn("inline-block will-change-transform", className)}>
      {children}
    </span>
  );
}
