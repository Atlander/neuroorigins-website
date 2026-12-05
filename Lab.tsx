import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useExperience } from "../lib/experience";
import { textShape, type ShapeName } from "../lib/scene/shapes";
import { ChapterLabel } from "../components/ui";

const FORMS: { key: ShapeName; name: string; eq: string[]; note: string }[] = [
  {
    key: "halvorsen",
    name: "Halvorsen",
    eq: ["x′ = −a·x − 4y − 4z − y²", "y′ = −a·y − 4z − 4x − z²", "z′ = −a·z − 4x − 4y − x²"],
    note: "a = 1.4",
  },
  {
    key: "aizawa",
    name: "Aizawa",
    eq: ["x′ = (z − b)·x − d·y", "y′ = d·x + (z − b)·y", "z′ = c + a·z − z³/3 − (x² + y²)(1 + e·z) + f·z·x³"],
    note: "six constants",
  },
  {
    key: "thomas",
    name: "Thomas",
    eq: ["x′ = sin y − b·x", "y′ = sin z − b·y", "z′ = sin x − b·z"],
    note: "b = 0.18",
  },
];

const SLIDERS = [
  { key: "entropy", label: "Entropy", min: 0, max: 1, hint: "order → noise" },
  { key: "flow", label: "Flow", min: 0, max: 3, hint: "still → rush" },
  { key: "aperture", label: "Aperture", min: 0, max: 4, hint: "sharp → dream" },
] as const;

type Vals = { entropy: number; flow: number; aperture: number };

/**
 * The Lab — an exhibition where the visitor takes the controls. Nothing here
 * simulates a product: it is the same generative system that renders the rest
 * of the page, opened up.
 */
export function Lab() {
  const { engine, ready, menuOpen } = useExperience();
  const root = useRef<HTMLElement>(null);
  const fpsRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [form, setForm] = useState<ShapeName | "">("halvorsen");
  const [word, setWord] = useState("");
  const [spoken, setSpoken] = useState<string | null>(null);
  const [vals, setVals] = useState<Vals>({ entropy: 0, flow: 1, aperture: 1 });

  const reset = useCallback(() => {
    setForm("halvorsen");
    setSpoken(null);
  }, []);

  // leaving the Lab hands the organism back to the scroll
  useEffect(() => {
    if (!ready) return;
    const leave = () => {
      engine?.override(null);
      reset();
    };
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: "top center",
      end: "bottom center",
      onLeave: leave,
      onLeaveBack: leave,
    });
    return () => st.kill();
  }, [ready, engine, reset]);

  useEffect(() => {
    if (menuOpen) reset();
  }, [menuOpen, reset]);

  useEffect(() => {
    if (!engine) return;
    const id = window.setInterval(() => {
      if (fpsRef.current) fpsRef.current.textContent = String(Math.round(engine.fps));
      if (countRef.current) countRef.current.textContent = engine.drawn.toLocaleString("en-US");
    }, 500);
    return () => window.clearInterval(id);
  }, [engine]);

  const choose = (k: ShapeName) => {
    setForm(k);
    setSpoken(null);
    engine?.override(k === "halvorsen" ? null : k);
  };

  const speak = (e: FormEvent) => {
    e.preventDefault();
    const w = word.trim().slice(0, 14);
    if (!w || !engine) return;
    const s = textShape(engine.count, w);
    if (!s) return;
    engine.override(s, { flat: true });
    setSpoken(w);
    setForm("");
  };

  const release = () => {
    engine?.override(null);
    reset();
  };

  const setVal = (key: keyof Vals, v: number) => {
    setVals((p) => ({ ...p, [key]: v }));
    if (engine) engine.params[key] = v;
  };

  const active = FORMS.find((f) => f.key === form);

  return (
    <section ref={root} id="lab" data-stop="lab" className="relative min-h-[100svh]" aria-labelledby="lab-title">
      {/* the stage: drag anywhere on it to turn the form */}
      {engine && (
        <div
          className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
          data-cursor="Drag"
          aria-hidden="true"
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            engine.rotate((e.clientX - drag.current.x) * 0.006, (e.clientY - drag.current.y) * 0.006);
            drag.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      )}

      <div className="pointer-events-none relative flex min-h-[100svh] flex-col px-5 pb-8 pt-24 md:px-10 md:pb-10 md:pt-28">
        <header className="md:max-w-[36rem]">
          <ChapterLabel no="04">The Lab</ChapterLabel>
          <h2
            id="lab-title"
            className="mt-7 font-display text-[clamp(2.4rem,5.2vw,5.4rem)] font-light leading-[0.94] tracking-[-0.035em]"
            data-reveal="lines"
          >
            An exhibition of what a browser can <em>imagine.</em>
          </h2>
          <p className="mt-5 max-w-[27rem] text-[0.98rem] text-bone/75" data-reveal="fade">
            Three equations and {engine ? "a few tens of thousands of particles" : "a great many particles"}. No
            images, no video — everything is computed as you watch. Take the controls.
          </p>
        </header>

        {/* room for the organism on small screens */}
        <div className="h-[44svh] md:hidden" aria-hidden="true" />

        {engine ? (
          <div className="pointer-events-auto mt-auto w-full bg-gradient-to-b from-transparent via-obsidian/80 to-obsidian/80 pt-8 md:max-w-[27rem] md:bg-none md:pt-10">
            {/* A */}
            <div className="border-t border-bone/15 py-5" data-reveal="fade">
              <div className="label flex justify-between">
                <span>
                  <span className="text-accent">A</span> — Morphology
                </span>
                <span className="normal-case tracking-[0.04em]">{active ? active.note : spoken ? "written by you" : ""}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Choose a strange attractor">
                {FORMS.map((f) => (
                  <button key={f.key} type="button" className="chip" aria-pressed={form === f.key} onClick={() => choose(f.key)}>
                    {f.name}
                  </button>
                ))}
              </div>
              <div className="mt-3 min-h-[3.9rem] font-display text-[0.95rem] italic leading-snug text-bone/70" aria-live="polite">
                {active
                  ? active.eq.map((line) => <div key={line}>{line}</div>)
                  : spoken && <div>The field is spelling “{spoken}”.</div>}
              </div>
            </div>

            {/* B */}
            <form className="border-t border-bone/15 py-5" onSubmit={speak} data-reveal="fade">
              <label htmlFor="lab-word" className="label block">
                <span className="text-accent">B</span> — Language
              </label>
              <div className="mt-2 flex items-end gap-3">
                <input
                  id="lab-word"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                  maxLength={14}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Type a word…"
                  className="min-w-0 flex-1 border-b border-bone/30 bg-transparent py-1.5 font-display text-[1.6rem] italic leading-none text-bone outline-none transition-colors placeholder:text-bone/35 focus:border-accent"
                />
                <button type="submit" className="chip" disabled={!word.trim()}>
                  Assemble
                </button>
                {spoken && (
                  <button type="button" className="chip" onClick={release}>
                    Release
                  </button>
                )}
              </div>
            </form>

            {/* C */}
            <div className="border-t border-bone/15 py-5" data-reveal="fade">
              <div className="label">
                <span className="text-accent">C</span> — Conditions
              </div>
              <div className="mt-2 space-y-1">
                {SLIDERS.map((s) => (
                  <label key={s.key} className="grid grid-cols-[5.2rem_1fr] items-center gap-3 text-[0.82rem] text-bone/80 sm:grid-cols-[5.2rem_1fr_7.5rem]">
                    {s.label}
                    <input
                      type="range"
                      className="range"
                      min={s.min}
                      max={s.max}
                      step={0.01}
                      value={vals[s.key]}
                      onChange={(e) => setVal(s.key, parseFloat(e.target.value))}
                      aria-valuetext={`${s.label} ${vals[s.key].toFixed(2)}`}
                    />
                    <span className="label hidden text-right normal-case tracking-[0.04em] sm:block">{s.hint}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* D */}
            <div className="label flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-bone/15 pt-5" data-reveal="fade">
              <span>
                <span className="text-accent">D</span> — Impulse: click the field · drag to turn
              </span>
              <span className="tabular-nums">
                <span ref={countRef}>{engine.count.toLocaleString("en-US")}</span> particles · <span ref={fpsRef}>60</span> fps
              </span>
            </div>
          </div>
        ) : (
          <p className="pointer-events-auto mt-auto max-w-[27rem] border-t border-bone/15 pt-5 text-[0.95rem] text-bone/70">
            The Lab runs on WebGL, which this device or browser is not offering right now. The rest of NeuroOrigins is
            all here — the live field will be waiting when you return on a device that supports it.
          </p>
        )}
      </div>
    </section>
  );
}
