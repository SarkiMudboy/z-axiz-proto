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
  subject: string;
  /** Accordion copy (Figma 13:1209). */
  description: string;
  features: readonly [string, string, string];
  /** Concept Card (Figma 13:1303). Counts are placeholders until templates exist. */
  card: {
    relation: string;
    relationCaption: string;
    tiles: readonly (readonly [label: string, value: string])[];
    limitation: string;
  };
  figure: { caption: string; alt: string };
};

export const CONCEPTS: readonly Concept[] = [
  {
    id: "two-stroke-engine",
    name: "Two-stroke engine",
    renderer: "3d",
    prompt: "Show how a two-stroke engine works.",
    subject: "Mechanics",
    // Expanded copy is not designed in Figma (only the collapsed state is).
    description:
      "Turn a cut-away engine and watch one full cycle happen in a single turn of the crankshaft.",
    features: ["Cut-away 3D model you can turn", "Four stages from upstroke to transfer", "Labels for every moving part"],
    card: {
      relation: "1 turn = 2 strokes",
      relationCaption: "One power stroke every crankshaft revolution",
      tiles: [
        ["Parts", "9"],
        ["Stages", "4"],
        ["Controls", "Orbit, play, speed"],
        ["Renderer", "3D"],
      ],
      limitation: "Simplified gas flow. Not to scale.",
    },
    figure: {
      caption: "Fig. 04 — Two-stroke engine",
      alt: "A cut-away 3D model of a two-stroke engine on a grid floor.",
    },
  },
  {
    id: "electric-field",
    name: "Electric field around charges",
    renderer: "2d",
    prompt: "Show the electric field around a positive and a negative charge.",
    subject: "Electromagnetism",
    description:
      "Place charges and see the field lines they create, with the direction shown along every line.",
    features: ["Positive and negative charges", "Field lines with direction arrows", "A choice of charge arrangements"],
    card: {
      relation: "E = kq / r²",
      relationCaption: "Field strength around a point charge",
      tiles: [
        ["Charges", "+1, −1"],
        ["View", "Field lines"],
        ["Arrangements", "3"],
        ["Renderer", "2D"],
      ],
      limitation: "Point charges in a vacuum, shown in a 2D plane.",
    },
    figure: {
      caption: "Fig. 04 — Electric dipole",
      alt: "Field lines running from a positive charge to a negative charge, with arrows showing their direction.",
    },
  },
  {
    id: "simple-pendulum",
    name: "Simple pendulum",
    renderer: "2d",
    prompt: "Show how a simple pendulum swings.",
    subject: "Mechanics",
    // Expanded copy is not designed in Figma (only the collapsed state is).
    description: "Set a pendulum swinging and see how its length sets the time each swing takes.",
    features: ["Adjustable length and starting angle", "Period and equilibrium marked", "Ideal model, clearly labelled"],
    card: {
      relation: "T ≈ 2π√(L/g)",
      relationCaption: "Period of an ideal pendulum (small angles)",
      tiles: [
        ["Length", "1.00 m"],
        ["Amplitude", "10°"],
        ["Period", "≈ 2.01 s"],
        ["Renderer", "2D"],
      ],
      limitation: "Ideal pendulum: no friction or air resistance, small angles.",
    },
    figure: {
      caption: "Fig. 04 — Simple pendulum",
      alt: "A pendulum hanging from a pivot, displaced 10 degrees, with length 1.00 metres and the equilibrium position marked.",
    },
  },
];

/** Event used by page-level CTAs to drive the composer without shared state. */
export const COMPOSER_PREFILL_EVENT = "zaxis:composer-prefill";
export type ComposerPrefillDetail = { conceptId: ConceptId };
