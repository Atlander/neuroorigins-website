import { useExperience } from "../lib/experience";
import { ChapterLabel } from "../components/ui";

const TERMS = [
  {
    no: "i",
    term: "Human potential",
    op: "×",
    body: "The origin. Every capability worth having begins as something a person wants to be able to do.",
  },
  {
    no: "ii",
    term: "Intelligence",
    op: "×",
    body: "The pattern. The ability to notice, connect and decide — whether it lives in a mind or in a model.",
  },
  {
    no: "iii",
    term: "Technology",
    op: "=",
    body: "The instrument. Tools that carry the repetitive weight, so attention can go where it matters.",
  },
  {
    no: "iv",
    term: "Innovation",
    op: "",
    body: "The result. What becomes possible when the first three are allowed to compound.",
  },
];

export function Philosophy() {
  const { engine } = useExperience();
  return (
    <>
      <section id="philosophy" data-stop="philosophy" className="relative px-5 pb-[16vh] pt-[24vh] md:px-10" aria-labelledby="philosophy-title">
        <h2 id="philosophy-title" className="sr-only">
          Philosophy
        </h2>
        <div className="md:ml-[44%]">
          <ChapterLabel no="02">Philosophy</ChapterLabel>
          <p
            className="mt-10 max-w-[44rem] font-display text-[clamp(1.9rem,3.5vw,3.7rem)] font-light leading-[1.08] tracking-[-0.022em]"
            data-reveal="scrub-words"
          >
            Intelligence was never the machine’s alone. It begins as a spark of human curiosity — and technology, used
            with intention, is how that spark learns to travel further than one mind could carry it.
          </p>
        </div>

        <div className="mt-[18vh] md:ml-[44%]">
          <p className="label mb-6" data-reveal="fade">
            The equation we work from
          </p>
          <ul>
            {TERMS.map((t) => (
              <li
                key={t.term}
                className="group relative grid grid-cols-[2rem_1fr] items-baseline gap-x-4 py-6 md:grid-cols-[2.5rem_minmax(0,1.1fr)_minmax(0,1fr)] md:gap-x-8 md:py-7"
                onPointerEnter={(e) => e.pointerType === "mouse" && engine?.pulseCenter()}
              >
                <span className="absolute inset-x-0 top-0 h-px bg-bone/15" data-reveal="rule" />
                <span className="label transition-colors duration-500 group-hover:text-accent">{t.no}</span>
                <h3 className="flex items-baseline gap-4 font-display text-[clamp(1.9rem,3.2vw,3.2rem)] font-light leading-none tracking-[-0.025em] transition-[transform,color] duration-700 ease-expo group-hover:translate-x-3 group-hover:italic group-hover:text-accent">
                  <span data-reveal="lines" className="block">
                    {t.term}
                  </span>
                  {t.op && (
                    <span className="font-sans text-[0.5em] font-light not-italic text-accent" aria-hidden="true" data-reveal="fade">
                      {t.op}
                    </span>
                  )}
                </h3>
                <p className="col-start-2 mt-3 max-w-[24rem] text-[0.95rem] leading-relaxed text-bone/70 md:col-start-3 md:mt-0" data-reveal="fade">
                  {t.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* a line of oversized type that travels sideways as the page moves down */}
      <div className="relative overflow-hidden py-[9vh]" aria-hidden="true">
        <p
          data-band
          className="w-max whitespace-nowrap font-display text-[19vw] font-extralight leading-[0.95] tracking-[-0.04em] will-change-transform md:text-[15vw]"
        >
          Human potential <span className="text-accent">×</span> <span className="outline-type italic">Intelligence</span>{" "}
          <span className="text-accent">×</span> Technology <span className="text-accent">→</span>{" "}
          <span className="outline-type italic">Innovation</span>
        </p>
      </div>
    </>
  );
}
