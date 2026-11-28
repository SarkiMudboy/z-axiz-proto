/**
 * The supported concepts shown on the homepage (PRD §9). Shared by the
 * composer's example chips and the "Supported concepts" accordion.
 */
export type RendererChoice = "auto" | "2d" | "3d";

export type ConceptId = "two-stroke-engine" | "electric-field" | "simple-pendulum";

export type Concept = {
  id: ConceptId;
  name: string;
  renderer: Exclude<RendererChoice, "auto">;
  /** Text placed in the composer when the example is chosen. */
  prompt: string;
};

export const CONCEPTS: readonly Concept[] = [
  {
    id: "two-stroke-engine",
    name: "Two-stroke engine",
    renderer: "3d",
    prompt: "Show how a two-stroke engine works.",
  },
  {
    id: "electric-field",
    name: "Electric field around charges",
    renderer: "2d",
    prompt: "Show the electric field around a positive and a negative charge.",
  },
  {
    id: "simple-pendulum",
    name: "Simple pendulum",
    renderer: "2d",
    prompt: "Show how a simple pendulum swings.",
  },
];

/** Event used by page-level CTAs to drive the composer without shared state. */
export const COMPOSER_PREFILL_EVENT = "zaxis:composer-prefill";
export type ComposerPrefillDetail = { conceptId: ConceptId };
