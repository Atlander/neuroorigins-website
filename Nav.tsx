import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { cn } from "../utils/cn";
import { CHAPTERS, type Chapter } from "../lib/site";
import { useExperience } from "../lib/experience";
import { Mark } from "./ui";

/**
 * Header, chapter read-out, progress rail and the full-screen Index.
 * When the Index opens the page steps aside and the organism stays;
 * hovering a chapter makes it rehearse that chapter's form.
 */
export function Nav() {
  const { ready, go, menuOpen, setMenuOpen, engine, reduced, setReduced } = useExperience();
  const [active, setActive] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (!ready) return;
    const sts = CHAPTERS.map((c, i) =>
      ScrollTrigger.create({
        trigger: `#${c.id}`,
        start: "top 55%",
        end: "bottom 55%",
        onToggle: (s) => s.isActive && setActive(i),
      })
    );
    return () => sts.forEach((s) => s.kill());
  }, [ready]);

  // without WebGL, the accent colour still follows the chapters
  useEffect(() => {
    if (!engine) document.documentElement.style.setProperty("--accent", CHAPTERS[active].accent);
  }, [active, engine]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setMenuOpen]);

  useEffect(() => {
    if (menuOpen) {
      wasOpen.current = true;
      first.current?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      wasOpen.current = false;
      engine?.override(null);
      btn.current?.focus({ preventScroll: true });
    }
  }, [menuOpen, engine]);

  const nav = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    setMenuOpen(false);
    go(id);
  };
  const preview = (c: Chapter) => (e: PointerEvent) => {
    if (e.pointerType === "mouse") engine?.override(c.shape, { duration: 1.1 });
  };

  const current = CHAPTERS[active];

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[70] flex h-16 items-center justify-between px-5 transition-[opacity,transform] duration-1000 ease-expo md:h-20 md:px-10",
          ready ? "opacity-100" : "pointer-events-none -translate-y-3 opacity-0"
        )}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-obsidian/85 to-transparent"
          aria-hidden="true"
        />
        <a href="#origin" onClick={nav("origin")} className="group flex items-center gap-3" aria-label="NeuroOrigins — return to the origin">
          <Mark className="transition-transform duration-700 ease-expo group-hover:rotate-[160deg]" />
          <span className="font-display text-[1.3rem] leading-none tracking-[-0.02em]">
            Neuro<em className="font-light">Origins</em>
          </span>
        </a>

        <div className="label absolute left-1/2 hidden -translate-x-1/2 items-center gap-3 md:flex" aria-hidden="true">
          <span className="text-accent tabular-nums">{current.no}</span>
          <span className="h-px w-8 bg-bone/30" />
          <span className="overflow-hidden">
            <span key={active} className="chapter-in text-bone">
              {current.label}
            </span>
          </span>
        </div>

        <button
          ref={btn}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="index-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          className="label flex cursor-pointer items-center gap-3 !text-bone"
        >
          <span key={menuOpen ? "c" : "o"} className="chapter-in">
            {menuOpen ? "Close" : "Index"}
          </span>
          <span className="burger" aria-hidden="true" />
        </button>
      </header>

      {/* progress rail */}
      <nav
        aria-label="Chapters"
        className={cn(
          "fixed right-5 top-1/2 z-[60] hidden -translate-y-1/2 flex-col items-end gap-1 transition-opacity duration-700 lg:flex xl:right-10",
          ready && !menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        {CHAPTERS.map((c, i) => (
          <a
            key={c.id}
            href={`#${c.id}`}
            onClick={nav(c.id)}
            aria-current={i === active ? "true" : undefined}
            className="group flex items-center gap-3 py-1.5"
          >
            <span className="label translate-x-2 opacity-0 transition-all duration-500 ease-expo group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
              {c.label}
            </span>
            <span
              className={cn(
                "block h-px transition-all duration-700 ease-expo",
                i === active ? "w-9 bg-accent" : "w-4 bg-bone/35 group-hover:w-6 group-hover:bg-bone"
              )}
            />
          </a>
        ))}
      </nav>

      {/* index */}
      <div
        id="index-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Index"
        inert={!menuOpen}
        className={cn("menu fixed inset-0 z-[65]", menuOpen && "is-open")}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian/90 via-obsidian/45 to-obsidian/10" onClick={() => setMenuOpen(false)} />
        <div className="relative flex h-full flex-col justify-between px-5 pb-8 pt-24 md:px-10 md:pb-10 md:pt-28">
          <ol className="my-auto w-fit" onPointerLeave={() => engine?.override(null)}>
            {CHAPTERS.map((c, i) => (
              <li key={c.id} className="menu-item" style={{ ["--i" as string]: i }}>
                <a
                  ref={i === 0 ? first : undefined}
                  href={`#${c.id}`}
                  onClick={nav(c.id)}
                  onPointerEnter={preview(c)}
                  className="group flex items-baseline gap-4 py-1 md:gap-6 md:py-1.5"
                >
                  <span className="label w-6 tabular-nums transition-colors duration-500 group-hover:text-accent">{c.no}</span>
                  <span className="font-display text-[clamp(2.5rem,8.4vh,5.75rem)] font-light leading-[1.02] tracking-[-0.03em] transition-[transform,color] duration-700 ease-expo group-hover:translate-x-3 group-hover:italic group-hover:text-accent group-focus-visible:italic group-focus-visible:text-accent">
                    {c.label}
                  </span>
                  <span className="label hidden translate-y-1 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 md:inline">
                    Form — {c.form}
                  </span>
                </a>
              </li>
            ))}
          </ol>

          <div className="label flex flex-wrap items-end justify-between gap-4">
            <p className="max-w-[20rem] normal-case tracking-normal text-[0.8rem] leading-relaxed text-dust">
              Hover a chapter and the organism rehearses its form. Choose one to travel there.
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={reduced}
              onClick={() => setReduced(!reduced)}
              className="label flex cursor-pointer items-center gap-3 !text-bone"
            >
              Reduce motion
              <span className={cn("relative h-5 w-9 rounded-full border transition-colors duration-500", reduced ? "border-accent bg-accent" : "border-bone/40")}>
                <span
                  className={cn(
                    "absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full transition-all duration-500 ease-expo",
                    reduced ? "left-[1.15rem] bg-obsidian" : "left-1 bg-bone"
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
