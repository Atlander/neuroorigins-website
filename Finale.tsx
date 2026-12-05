import { useState } from "react";
import { CHAPTERS, FIELDS, SOCIALS } from "../lib/site";
import { useExperience } from "../lib/experience";
import { ReactiveLine } from "../components/ReactiveLine";
import { Arrow, ChapterLabel, Magnetic, Mark } from "../components/ui";
import { cn } from "../utils/cn";

/** The ending: everything resolves into the mark, and the invitation sits inside it. */
export function Finale() {
  const { setMenuOpen } = useExperience();
  const [shared, setShared] = useState<string | null>(null);

  const share = async () => {
    const data = {
      title: "NeuroOrigins",
      text: "The next evolution starts with intelligence.",
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(data.url);
      setShared("Link copied");
    } catch (err) {
      if ((err as DOMException)?.name === "AbortError") return;
      setShared("Copy the address bar to share");
    }
    window.setTimeout(() => setShared(null), 2600);
  };

  return (
    <section id="begin" data-stop="begin" data-stage className="relative h-[185vh]" aria-labelledby="begin-title">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center px-5 text-center">
        <ChapterLabel no="06" className="justify-center">
          Begin
        </ChapterLabel>
        <h2
          id="begin-title"
          className="text-shade mt-6 max-w-[min(33rem,78vw)] font-display text-[clamp(2.3rem,5vw,5rem)] font-light leading-[0.95] tracking-[-0.035em]"
          data-reveal="lines"
          data-start="top 55%"
        >
          Every evolution has an <em>origin.</em>
        </h2>
        <p className="text-shade mt-4 max-w-[17rem] text-[0.95rem] text-bone/80 md:mt-5 md:max-w-[19rem]" data-reveal="fade" data-start="top 55%" data-delay="0.15">
          This one is yours. Step inside, and see what you become capable of.
        </p>
        <div className="mt-6 md:mt-8" data-reveal="fade" data-start="top 55%" data-delay="0.3">
          <Magnetic strength={0.45}>
            <button type="button" className="btn" data-cursor="Open" onClick={() => setMenuOpen(true)}>
              <span className="roll">
                <span>Explore NeuroOrigins</span>
                <span aria-hidden="true">Explore NeuroOrigins</span>
              </span>
              <span className="btn-dot">
                <Arrow />
              </span>
            </button>
          </Magnetic>
        </div>
        <button type="button" className="link label mt-5 cursor-pointer md:mt-7" onClick={share} aria-live="polite">
          {shared ?? "Share this experience"}
        </button>
      </div>
    </section>
  );
}

export function Footer() {
  const { go, reduced, setReduced } = useExperience();
  const year = new Date().getFullYear();
  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    go(id);
  };

  return (
    <footer data-stop="footer" className="relative overflow-hidden px-5 pb-6 pt-[18vh] md:px-10 md:pb-8">
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-12">
        <div className="col-span-2 md:col-span-5">
          <Mark className="h-9 w-9" />
          <p
            className="mt-6 max-w-[25rem] font-display text-[clamp(1.6rem,2.5vw,2.5rem)] font-light leading-[1.08] tracking-[-0.02em]"
            data-reveal="lines"
          >
            Think smarter. Work more efficiently. <em>Unlock what you are capable of.</em>
          </p>
        </div>

        <nav aria-label="Chapters" className="md:col-span-2 md:col-start-7">
          <h2 className="label">Chapters</h2>
          <ul className="mt-4 space-y-1.5 text-[0.95rem]">
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <a href={`#${c.id}`} onClick={jump(c.id)} className="link text-bone/85">
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Fields" className="md:col-span-2">
          <h2 className="label">Fields</h2>
          <ul className="mt-4 space-y-1.5 text-[0.95rem]">
            {FIELDS.map((f) => (
              <li key={f.id}>
                <a href={`#${f.id}`} onClick={jump(f.id)} className="link text-bone/85">
                  {f.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-2 md:col-span-2">
          <h2 className="label">{SOCIALS.length ? "Elsewhere" : "Preferences"}</h2>
          <ul className="mt-4 space-y-1.5 text-[0.95rem]">
            {SOCIALS.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noreferrer noopener" className="link text-bone/85">
                  {s.label}
                </a>
              </li>
            ))}
            <li>
              <button
                type="button"
                role="switch"
                aria-checked={reduced}
                onClick={() => setReduced(!reduced)}
                className="link cursor-pointer text-bone/85"
              >
                Motion: {reduced ? "reduced" : "full"}
              </button>
            </li>
            <li>
              <a href="#origin" onClick={jump("origin")} className="link inline-flex items-center gap-2 whitespace-nowrap text-bone/85">
                Back to the origin <Arrow dir="up" className="h-3 w-3" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <p
        aria-label="NeuroOrigins"
        className={cn(
          "mt-[13vh] whitespace-nowrap font-display text-[calc((100vw-2.5rem)/4.95)] font-light leading-[0.82] md:text-[calc((100vw-6rem)/4.9)] tracking-[-0.05em]",
          "-ml-[0.04em] select-none pb-[0.16em]"
        )}
      >
        <ReactiveLine
          segs={[
            { t: "Neuro", join: true },
            { t: "Origins", italic: true },
          ]}
          peak={820}
          radius={300}
        />
      </p>

      <div className="label mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-bone/15 pt-5">
        <span>© {year} NeuroOrigins</span>
        <span>Rendered live in your browser — no images, no video</span>
        <span>The next evolution starts with intelligence</span>
      </div>
    </footer>
  );
}
