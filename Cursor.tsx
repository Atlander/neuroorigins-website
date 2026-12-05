import { useEffect, useRef } from "react";
import gsap from "gsap";
import { finePointer, useExperience } from "../lib/experience";

/**
 * A companion ring that trails the native cursor, widens over anything
 * interactive and carries a word when an element offers one (data-cursor).
 * The native cursor is never hidden.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const { reduced } = useExperience();

  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer()) return;
    gsap.set(el, { xPercent: -50, yPercent: -50 });
    const x = gsap.quickTo(el, "x", { duration: reduced ? 0.01 : 0.5, ease: "power3" });
    const y = gsap.quickTo(el, "y", { duration: reduced ? 0.01 : 0.5, ease: "power3" });
    const move = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
      el.style.opacity = "1";
      const target = e.target as HTMLElement | null;
      const hit = target?.closest?.<HTMLElement>("[data-cursor], a, button, input, label") ?? null;
      const text = hit?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
      el.classList.toggle("is-active", !!hit);
      el.classList.toggle("has-label", !!text);
      if (label.current && label.current.textContent !== text) label.current.textContent = text;
    };
    const leave = () => {
      el.style.opacity = "0";
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);

  return (
    <div ref={ref} className="cursor" aria-hidden="true">
      <span ref={label} />
    </div>
  );
}
