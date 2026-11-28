/** The four "How it works" steps (Figma 14:790, panels 14:279–14:282). */
export type HowStep = {
  index: string;
  title: string;
  text: string;
  figure: string;
  alt: string;
};

export const HOW_STEPS: readonly HowStep[] = [
  {
    index: "[01] Understand",
    title: "Reads what’s on the page",
    text: "Finds the concept, its parts, their labels and how they connect. If it isn’t sure, it tells you.",
    figure: "how-02a",
    alt: "Fig. 02a, as uploaded: the engine diagram with detected parts boxed and labelled cylinder, piston and crankshaft.",
  },
  {
    index: "[02] Plan",
    title: "Chooses how to show it",
    text: "Decides whether 2D or 3D explains it better, and matches it to a model built for that concept.",
    figure: "how-02b",
    alt: "Fig. 02b, sampling: the diagram dissolving into characters, tagged renderer 3D and template two-stroke engine.",
  },
  {
    index: "[03] Check",
    title: "Checks it before you see it",
    text: "Every model is validated before it reaches your screen. Nothing unverified gets rendered.",
    figure: "how-02c",
    alt: "Fig. 02c, validated: the settled character outline of the engine with checks for parts, motion, labels and limits.",
  },
  {
    index: "[04] Explore",
    title: "Hands you the model",
    text: "Turn it, play it, select a part and step through each stage at your own pace.",
    figure: "how-02d",
    alt: "Fig. 02d, interactive 3D: a cut-away 3D model of the engine on a grid floor.",
  },
];
