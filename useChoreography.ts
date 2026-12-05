import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Page-wide scroll choreography, declared in markup:
 *   data-reveal="lines"        masked line-by-line rise
 *   data-reveal="fade"         soft rise + fade (data-delay="0.2")
 *   data-reveal="rule"         hairline draws from the left
 *   data-reveal="scrub-words"  words illuminate as you read down the page
 *   data-parallax="0.3"        depth drift, scrubbed
 *   data-band                  oversized type that travels sideways with scroll
 * With reduced motion nothing is hidden and nothing moves.
 */
export function useChoreography(ready: boolean, reduced: boolean) {
  useLayoutEffect(() => {
    if (!ready || reduced) return;
    const splits: SplitText[] = [];
    const ctx = gsap.context(() => {
      // content inside a pinned "stage" reveals when the stage arrives, not when
      // the element's own (never-changing) position would cross the fold
      const when = (el: HTMLElement, fallback: string) => {
        const stage = el.closest<HTMLElement>("[data-stage]");
        return stage
          ? { trigger: stage, start: "top 42%", once: true }
          : { trigger: el, start: el.dataset.start || fallback, once: true };
      };

      gsap.utils.toArray<HTMLElement>('[data-reveal="lines"]').forEach((el) => {
        splits.push(
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "split-line",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.lines, {
                yPercent: 118,
                duration: 1.25,
                ease: "expo.out",
                stagger: 0.09,
                delay: parseFloat(el.dataset.delay || "0"),
                scrollTrigger: when(el, "top 90%"),
              }),
          })
        );
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal="fade"]').forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          y: 26,
          duration: 1.2,
          ease: "power3.out",
          delay: parseFloat(el.dataset.delay || "0"),
          scrollTrigger: when(el, "top 92%"),
        });
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal="rule"]').forEach((el) => {
        gsap.from(el, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.5,
          ease: "expo.out",
          scrollTrigger: when(el, "top 94%"),
        });
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal="scrub-words"]').forEach((el) => {
        const s = SplitText.create(el, { type: "words" });
        splits.push(s);
        gsap.fromTo(
          s.words,
          { opacity: 0.16 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.12,
            scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 48%", scrub: 0.5 },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        const p = parseFloat(el.dataset.parallax || "0.2");
        gsap.fromTo(
          el,
          { yPercent: -50 * p },
          {
            yPercent: 50 * p,
            ease: "none",
            scrollTrigger: { trigger: el.parentElement || el, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-band]").forEach((el) => {
        gsap.fromTo(
          el,
          { xPercent: 6 },
          {
            xPercent: -62,
            ease: "none",
            scrollTrigger: { trigger: el.parentElement || el, start: "top bottom", end: "bottom top", scrub: 0.6 },
          }
        );
      });
    });
    ScrollTrigger.refresh();
    return () => {
      ctx.revert();
      splits.forEach((s) => s.revert());
    };
  }, [ready, reduced]);
}
