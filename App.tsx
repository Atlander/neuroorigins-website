import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { cn } from "./utils/cn";
import { Organism } from "./lib/scene/Organism";
import { ExperienceContext, type Experience } from "./lib/experience";
import { useChoreography } from "./lib/useChoreography";
import { Preloader } from "./components/Preloader";
import { Nav } from "./components/Nav";
import { Cursor } from "./components/Cursor";
import { Hero } from "./sections/Hero";
import { Philosophy } from "./sections/Philosophy";
import { Disciplines } from "./sections/Disciplines";
import { Lab } from "./sections/Lab";
import { Vision } from "./sections/Vision";
import { Finale, Footer } from "./sections/Finale";

gsap.registerPlugin(ScrollTrigger);
// keep choreography on wall-clock time even if a frame runs long
gsap.ticker.lagSmoothing(0);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [engine, setEngine] = useState<Organism | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [preDone, setPreDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  /* Boot: start the organism, grow its morphologies, wait for type. */
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    let dead = false;
    let eng: Organism | null = null;
    const fonts = Promise.all([
      document.fonts.load('300 64px "Fraunces"'),
      document.fonts.load('italic 300 64px "Fraunces"'),
      document.fonts.load('400 16px "Geist"'),
    ]).catch(() => undefined);

    (async () => {
      try {
        if (!Organism.supported() || !canvasRef.current) throw new Error("no webgl");
        eng = new Organism(canvasRef.current, { reduced: reducedRef.current });
        setEngine(eng);
        await eng.generate((p, name) => {
          if (dead) return;
          setProgress(p * 0.92);
          setStage(name);
        });
      } catch {
        eng?.destroy();
        eng = null;
        if (!dead) {
          setEngine(null);
          setWebgl(false);
        }
      }
      await Promise.race([fonts, wait(2500)]);
      if (dead) return;
      setProgress(1);
      setLoaded(true);
    })();

    return () => {
      dead = true;
      eng?.destroy();
    };
  }, []);

  /* Motion preference: system setting first, in-page toggle after. */
  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", reduced);
    engine?.setReduced(reduced);
  }, [reduced, engine]);

  /* Smooth scroll (skipped entirely with reduced motion). */
  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  /* Hold the page still during the opening and while the Index is open. */
  useEffect(() => {
    const locked = !ready || menuOpen;
    document.documentElement.classList.toggle("is-locked", locked);
    const lenis = lenisRef.current;
    if (lenis) {
      if (locked) lenis.stop();
      else lenis.start();
    }
  }, [ready, menuOpen, reduced]);

  useChoreography(ready, reduced);

  const go = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    document.documentElement.classList.remove("is-locked");
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.start();
      lenis.scrollTo(el, {
        duration: 2.4,
        force: true,
        easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      });
    } else {
      el.scrollIntoView({ behavior: "auto", block: "start" });
    }
  }, []);

  const ctx = useMemo<Experience>(
    () => ({ engine, webgl, ready, reduced, setReduced, go, menuOpen, setMenuOpen }),
    [engine, webgl, ready, reduced, go, menuOpen]
  );

  return (
    <ExperienceContext.Provider value={ctx}>
      <a href="#philosophy" className="skip-link">
        Skip to content
      </a>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          "fixed left-0 top-0 h-lvh w-full transition-opacity duration-[1800ms]",
          engine ? "opacity-100" : "opacity-0",
          !webgl && "hidden"
        )}
      />
      {!webgl && (
        <div className="fallback-bg fixed inset-0" aria-hidden="true">
          <div className="fallback-ring" />
        </div>
      )}

      {!preDone && (
        <Preloader
          progress={progress}
          stage={stage}
          loaded={loaded}
          onReveal={() => setReady(true)}
          onDone={() => setPreDone(true)}
        />
      )}

      <Nav />
      <Cursor />

      <div
        className={cn(
          "relative z-10 transition-opacity duration-700",
          !ready && "invisible",
          menuOpen && "pointer-events-none opacity-0"
        )}
      >
        <main id="content">
          <Hero />
          <Philosophy />
          <Disciplines />
          <Lab />
          <Vision />
          <Finale />
        </main>
        <Footer />
      </div>
    </ExperienceContext.Provider>
  );
}
