import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useExperience } from "../lib/experience";
import { Mark } from "./ui";

/**
 * The opening. The counter tracks real work — every morphology is being
 * grown while it runs — and the dust already drifting behind it is the
 * organism itself. At 100 the counter lifts away and the dust converges.
 */
export function Preloader({
  progress,
  stage,
  loaded,
  onReveal,
  onDone,
}: {
  progress: number;
  stage: string;
  loaded: boolean;
  onReveal: () => void;
  onDone: () => void;
}) {
  const { engine, reduced } = useExperience();
  const root = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const val = useRef({ v: 0 });
  const exited = useRef(false);
  const cb = useRef({ onReveal, onDone, engine, reduced });
  cb.current = { onReveal, onDone, engine, reduced };

  useEffect(() => {
    const exit = () => {
      const { onReveal, onDone, engine, reduced } = cb.current;
      if (reduced) {
        engine?.skipIntro();
        onReveal();
        gsap.to(root.current, { autoAlpha: 0, duration: 0.3, onComplete: onDone });
        return;
      }
      engine?.playIntro(3.8);
      gsap
        .timeline({ onComplete: onDone })
        .to("[data-pre-fade]", { autoAlpha: 0, y: -8, duration: 0.7, ease: "power2.out", stagger: 0.06 }, 0)
        .to("[data-pre-num]", { yPercent: -112, duration: 1.15, ease: "expo.inOut" }, 0.1)
        .to(bar.current, { scaleX: 0, transformOrigin: "right center", duration: 1.1, ease: "expo.inOut" }, 0.2)
        .call(onReveal, [], 1.55)
        .to({}, { duration: 0.2 });
    };

    const target = loaded ? 100 : Math.min(94, progress * 100);
    const tw = gsap.to(val.current, {
      v: target,
      duration: cb.current.reduced ? 0.15 : loaded ? 1.2 : 1,
      ease: loaded ? "power2.inOut" : "power2.out",
      onUpdate: () => {
        const v = val.current.v;
        if (num.current) num.current.textContent = String(Math.round(v)).padStart(3, "0");
        if (bar.current) bar.current.style.transform = `scaleX(${v / 100})`;
      },
      onComplete: () => {
        if (!loaded || exited.current) return;
        exited.current = true;
        exit();
      },
    });
    return () => {
      if (!exited.current) tw.kill();
    };
  }, [progress, loaded]);

  return (
    <div
      ref={root}
      className="fixed inset-0 z-[90] flex flex-col justify-between p-5 md:p-10"
      role="status"
      aria-live="polite"
      aria-label="Loading NeuroOrigins"
    >
      <div className="label flex items-start justify-between" data-pre-fade>
        <span className="flex items-center gap-3 text-bone">
          <Mark className="h-6 w-6" /> NeuroOrigins
        </span>
        <span className="text-right">
          Growing morphologies
          <br />
          <span className="text-accent">{stage || "dust"}</span>
        </span>
      </div>

      <div className="flex items-end justify-between gap-6">
        <div className="overflow-hidden pb-[0.5vw]">
          <span
            ref={num}
            data-pre-num
            className="block font-display text-[30vw] font-thin leading-[0.78] tracking-[-0.04em] tabular-nums md:text-[19vw]"
          >
            000
          </span>
        </div>
        <p className="label max-w-[13rem] pb-2 text-right" data-pre-fade>
          Nothing here is a video.
          <br />
          It is being computed now.
        </p>
      </div>

      <div ref={bar} className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 bg-accent" />
    </div>
  );
}
