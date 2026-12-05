import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { cn } from "../utils/cn";
import { useExperience } from "../lib/experience";
import { ReactiveLine } from "../components/ReactiveLine";
import { Arrow, Magnetic } from "../components/ui";

const Mask = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn("-mb-[0.14em] block overflow-hidden pb-[0.14em] pr-[0.12em]", className)}>{children}</span>
);

export function Hero() {
  const { ready, reduced, go, engine } = useExperience();
  const root = useRef<HTMLElement>(null);
  const [settled, setSettled] = useState(false);

  // Entrance: letters rise heavy and thin out as they land, while the dust
  // behind them finishes converging into the first form.
  useLayoutEffect(() => {
    if (!ready) return;
    if (reduced) {
      setSettled(true);
      return;
    }
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: "expo.out" }, onComplete: () => setSettled(true) })
        .from("[data-ch]", { yPercent: 128, fontWeight: 820, duration: 1.7, stagger: 0.024 }, 0)
        .from('[data-hero="fade"]', { autoAlpha: 0, y: 22, duration: 1.4, stagger: 0.09 }, 0.6)
        .from('[data-hero="rule"]', { scaleX: 0, transformOrigin: "left center", duration: 1.8 }, 0.5);
    }, root);
    return () => ctx.revert();
  }, [ready, reduced]);

  return (
    <section
      ref={root}
      id="origin"
      data-stop="hero"
      className="relative flex min-h-[100svh] flex-col px-5 pb-6 pt-24 md:px-10 md:pb-8 md:pt-28"
    >
      <div className="flex items-start justify-between gap-6">
        <p className="label" data-hero="fade">
          An AI-driven technology
          <br />
          &amp; self-development brand
        </p>
        <p className="label hidden text-right md:block" data-hero="fade">
          Form 01 — Thomas attractor
          <br />
          <span className="normal-case tracking-[0.06em]">x′ = sin y − b·x</span>
        </p>
      </div>

      <div className="mt-auto">
        <h1
          aria-label="The next evolution starts with intelligence."
          className="font-display text-[clamp(2.9rem,14.4vw,5.4rem)] font-light leading-[0.88] tracking-[-0.035em] md:text-[clamp(4rem,min(8.6vw,17.5svh),12.5rem)] md:leading-[0.86]"
        >
          <Mask>
            <ReactiveLine segs={[{ t: "The next" }]} enabled={settled} />
          </Mask>
          <Mask className="md:pl-[9vw]">
            <ReactiveLine segs={[{ t: "evolution" }]} enabled={settled} />
          </Mask>
          <Mask>
            <ReactiveLine segs={[{ t: "starts with" }]} enabled={settled} />
          </Mask>
          <Mask className="md:pl-[16vw]">
            <ReactiveLine
              segs={[
                { t: "intelligence", italic: true, join: true },
                { t: ".", accent: true },
              ]}
              enabled={settled}
            />
          </Mask>
        </h1>

        <div className="mt-8 flex flex-col gap-8 md:mt-10 md:flex-row md:items-end md:justify-between">
          <div className="label hidden items-center gap-4 md:flex" data-hero="fade">
            <span className="relative block h-12 w-px overflow-hidden bg-bone/20">
              <span className="scroll-cue absolute inset-0 bg-accent" />
            </span>
            Scroll to evolve
          </div>

          <div className="md:ml-auto md:max-w-[26rem]">
            <p className="text-[0.98rem] leading-relaxed text-bone/80" data-hero="fade">
              NeuroOrigins helps people think smarter, work more efficiently and unlock their potential — through
              artificial intelligence, automation and digital innovation.
            </p>
            <div className="mt-6 flex items-center gap-6" data-hero="fade">
              <Magnetic>
                <a
                  href="#philosophy"
                  className="btn"
                  data-cursor="Enter"
                  onClick={(e) => {
                    e.preventDefault();
                    go("philosophy");
                  }}
                >
                  <span className="roll">
                    <span>Enter the origin</span>
                    <span aria-hidden="true">Enter the origin</span>
                  </span>
                  <span className="btn-dot">
                    <Arrow dir="down" />
                  </span>
                </a>
              </Magnetic>
              {engine && (
                <span className="label hidden sm:block">
                  Move to disturb
                  <br />
                  Click to pulse
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="mt-6 h-px w-full bg-bone/15" data-hero="rule" />
      </div>
    </section>
  );
}
