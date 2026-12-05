import { cn } from "../utils/cn";
import { useExperience } from "../lib/experience";
import { ChapterLabel } from "../components/ui";

type Layout = "left" | "right" | "split" | "bridge";

interface Field {
  stop: string;
  no: string;
  title: string[];
  tag: string;
  body: string;
  form: string;
  note: string;
  layout: Layout;
}

const DATA: Field[] = [
  {
    stop: "ai",
    no: "01",
    title: ["Artificial", "Intelligence"],
    tag: "Thinking, extended.",
    body: "We explore how artificial intelligence can sharpen the way people reason, learn and decide — a partner to human thinking, never a substitute for it.",
    form: "Manifold",
    note: "A folded surface: the shape a problem takes once it is understood.",
    layout: "left",
  },
  {
    stop: "automation",
    no: "02",
    title: ["Intelligent", "Automation"],
    tag: "Work that runs itself.",
    body: "Repetitive work deserves a system, not your attention. We focus on automation that quietly hands your hours back to you.",
    form: "Circuit",
    note: "A knot with no beginning and no end: motion that sustains itself.",
    layout: "right",
  },
  {
    stop: "innovation",
    no: "03",
    title: ["Digital Innovation"],
    tag: "New structures for new problems.",
    body: "We look at emerging digital tools with one question in mind: what can people build with this that they could not build before?",
    form: "Construct",
    note: "Nested lattices: every new structure stands inside an older one.",
    layout: "split",
  },
  {
    stop: "self",
    no: "04",
    title: ["Productivity &", "Self-Development"],
    tag: "The upgrade is you.",
    body: "Technology only matters if the person using it grows. We pair smarter tools with better habits of focus, thinking and work.",
    form: "Bloom",
    note: "Golden-angle growth: small, consistent turns that compound.",
    layout: "bridge",
  },
];

/** Four compositions — no two fields share a layout. */
const L: Record<Layout, { main: string; title: string; body: string }> = {
  left: {
    main: "md:justify-center md:items-start",
    title: "md:text-[clamp(3rem,7.4vw,8rem)]",
    body: "",
  },
  right: {
    main: "md:justify-center md:items-end md:text-right lg:pr-14",
    title: "md:text-[clamp(3rem,7.4vw,8rem)]",
    body: "md:ml-auto",
  },
  split: {
    main: "md:justify-between md:items-center md:text-center",
    title: "md:text-[clamp(3rem,9.6vw,10.5rem)]",
    body: "md:mx-auto md:max-w-[34rem]",
  },
  bridge: {
    main: "md:justify-between md:items-start",
    title: "md:text-[clamp(3rem,6.6vw,7.25rem)]",
    body: "",
  },
};

function FieldPanel({ f }: { f: Field }) {
  const { engine } = useExperience();
  const l = L[f.layout];
  return (
    <article id={`field-${f.stop}`} data-stop={f.stop} data-stage className="relative h-[175vh]" aria-labelledby={`title-${f.stop}`}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* scrim so copy stays legible when the organism sits behind it on small screens */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent md:hidden"
          aria-hidden="true"
        />
        <div className="relative flex h-full flex-col px-5 pb-8 pt-24 md:px-10 md:pb-10 md:pt-28">
          <div className="label flex items-center justify-between" data-reveal="fade" data-start="top 70%">
            <span>
              <span className="text-accent">{f.no}</span> / 04
            </span>
            <span>Form — {f.form}</span>
          </div>

          <div className={cn("flex flex-1 flex-col justify-end", l.main)}>
            <h3
              id={`title-${f.stop}`}
              className={cn(
                "cursor-default font-display text-[clamp(2.35rem,11vw,4.5rem)] font-light leading-[0.9] tracking-[-0.035em]",
                l.title,
                f.layout === "split" && "md:pt-[3vh]"
              )}
              onPointerEnter={(e) => e.pointerType === "mouse" && engine?.pulseCenter()}
              data-reveal="lines"
              data-start="top 70%"
            >
              {f.title.map((line, i) => (
                <span key={i} className={cn("block", i === 1 && f.layout !== "right" && "md:pl-[5vw]", i === 1 && "italic")}>
                  {line}
                </span>
              ))}
            </h3>

            <div className={cn("mt-6 max-w-[27rem] md:mt-9", l.body)}>
              <p className="font-display text-[1.5rem] italic leading-tight text-accent md:text-[1.75rem]" data-reveal="fade" data-start="top 70%">
                {f.tag}
              </p>
              <p className="mt-4 text-[0.98rem] leading-relaxed text-bone/80" data-reveal="fade" data-start="top 70%" data-delay="0.1">
                {f.body}
              </p>
              <p className="label mt-6 normal-case tracking-[0.04em]" data-reveal="fade" data-start="top 70%" data-delay="0.2">
                {f.note}
              </p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function Disciplines() {
  return (
    <section id="disciplines" className="relative" aria-labelledby="disciplines-title">
      <header className="flex flex-col px-5 pb-[8vh] pt-[10vh] md:items-center md:px-10 md:text-center">
        <ChapterLabel no="03">What we do</ChapterLabel>
        <h2
          id="disciplines-title"
          className="mt-8 font-display text-[clamp(2.9rem,8.4vw,9rem)] font-light leading-[0.9] tracking-[-0.04em]"
          data-reveal="lines"
        >
          Four fields.
          <br />
          <em>One organism.</em>
        </h2>
        <p className="mt-8 max-w-[31rem] text-bone/75" data-reveal="fade">
          The same particles, rearranged. Each of our fields is a different shape of a single idea: making people more
          capable than they were yesterday.
        </p>
      </header>
      {DATA.map((f) => (
        <FieldPanel key={f.stop} f={f} />
      ))}
    </section>
  );
}
