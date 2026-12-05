import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { cn } from "../utils/cn";
import { useExperience } from "../lib/experience";
import { ChapterLabel } from "../components/ui";

const LINES: ReactNode[] = [
  <>
    We are heading somewhere <em>specific.</em>
  </>,
  <>A future where anyone can extend what they are capable of.</>,
  <>Where tools think alongside you, and routine work takes care of itself.</>,
  <>
    Where the distance between an idea and its realisation keeps getting <em>shorter.</em>
  </>,
  <>
    Not artificial intelligence. <em className="text-accent">Amplified people.</em>
  </>,
];

/**
 * The Vision — a held shot. The landscape keeps running toward the viewer
 * while five statements pass through focus, one per scroll-beat.
 */
export function Vision() {
  const { ready, reduced } = useExperience();
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!ready || reduced) return;
    const ctx = gsap.context(() => {
      const lines = gsap.utils.toArray<HTMLElement>("[data-vision-line]");
      const ticks = gsap.utils.toArray<HTMLElement>("[data-vision-tick]");
      gsap.set(lines, { autoAlpha: 0 });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: "top 35%", end: "bottom bottom", scrub: 0.7 },
      });
      lines.forEach((el, i) => {
        tl.fromTo(
          el,
          { autoAlpha: 0, y: 46, filter: "blur(14px)" },
          { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1, ease: "power2.out" }
        );
        if (ticks[i]) tl.to(ticks[i], { scaleX: 1, duration: 1, ease: "none" }, "<");
        tl.to({}, { duration: 0.8 });
        if (i < lines.length - 1) {
          tl.to(el, { autoAlpha: 0, y: -46, filter: "blur(14px)", duration: 0.9, ease: "power2.in" });
        }
      });
      tl.to({}, { duration: 0.6 });
    }, root);
    return () => ctx.revert();
  }, [ready, reduced]);

  const lineClass =
    "text-shade font-display font-light tracking-[-0.03em] text-[clamp(1.95rem,4.4vw,4.6rem)] leading-[1.04]";

  if (reduced) {
    return (
      <section ref={root} id="vision" data-stop="vision" className="relative px-5 py-[22vh] md:px-10" aria-labelledby="vision-title">
        <h2 id="vision-title" className="sr-only">
          Vision
        </h2>
        <ChapterLabel no="05">Vision</ChapterLabel>
        <div className="mx-auto mt-16 max-w-[58rem] space-y-[14vh] text-center">
          {LINES.map((l, i) => (
            <p key={i} className={lineClass}>
              {l}
            </p>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={root} id="vision" data-stop="vision" className="relative h-[480vh]" aria-labelledby="vision-title">
      <h2 id="vision-title" className="sr-only">
        Vision
      </h2>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute left-5 top-24 md:left-10 md:top-28">
          <ChapterLabel no="05">Vision</ChapterLabel>
        </div>
        {LINES.map((l, i) => (
          <p
            key={i}
            data-vision-line
            className={cn(lineClass, "absolute inset-x-0 top-[17%] mx-auto max-w-[min(60rem,90vw)] px-5 text-center will-change-transform")}
          >
            {l}
          </p>
        ))}
        <div className="label absolute inset-x-0 bottom-8 flex items-center justify-center gap-2" aria-hidden="true">
          {LINES.map((_, i) => (
            <span key={i} className="relative block h-px w-8 bg-bone/25 md:w-12">
              <span data-vision-tick className="absolute inset-0 origin-left scale-x-0 bg-accent" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
