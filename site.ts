import type { ShapeName } from "./scene/shapes";

export interface Chapter {
  id: string;
  no: string;
  label: string;
  form: string;
  shape: ShapeName;
  accent: string;
}

/** The chapters of the experience, in scroll order. */
export const CHAPTERS: Chapter[] = [
  { id: "origin", no: "01", label: "Origin", form: "Thomas attractor", shape: "thomas", accent: "#ff4d1f" },
  { id: "philosophy", no: "02", label: "Philosophy", form: "Dendrite", shape: "dendrite", accent: "#ff6a3d" },
  { id: "disciplines", no: "03", label: "What we do", form: "Four fields", shape: "circuit", accent: "#d2f25a" },
  { id: "lab", no: "04", label: "The Lab", form: "Halvorsen attractor", shape: "halvorsen", accent: "#d2f25a" },
  { id: "vision", no: "05", label: "Vision", form: "Horizon", shape: "horizon", accent: "#ffc46b" },
  { id: "begin", no: "06", label: "Begin", form: "Iris", shape: "iris", accent: "#ff4d1f" },
];

export const FIELDS = [
  { id: "field-ai", label: "Artificial Intelligence" },
  { id: "field-automation", label: "Intelligent Automation" },
  { id: "field-innovation", label: "Digital Innovation" },
  { id: "field-self", label: "Productivity & Self-Development" },
];

/**
 * Social / contact links. Intentionally empty: none have been provided, and
 * the site never renders a link that goes nowhere. Add entries here and the
 * footer picks them up, e.g. { label: "Instagram", href: "https://…" }.
 */
export const SOCIALS: { label: string; href: string }[] = [];
