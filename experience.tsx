import { createContext, useContext } from "react";
import type { Organism } from "./scene/Organism";

export interface Experience {
  /** the WebGL organism, or null when WebGL is unavailable */
  engine: Organism | null;
  webgl: boolean;
  /** true once the opening sequence hands over to the page */
  ready: boolean;
  reduced: boolean;
  setReduced: (v: boolean) => void;
  /** scroll to a section by id */
  go: (id: string) => void;
  menuOpen: boolean;
  setMenuOpen: (v: boolean) => void;
}

export const ExperienceContext = createContext<Experience>(null as unknown as Experience);
export const useExperience = () => useContext(ExperienceContext);

export const finePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
