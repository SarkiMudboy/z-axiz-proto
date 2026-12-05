import type { VisualizationSpecInput } from "@/modules/visualization/specification/schema";

/**
 * Hand-authored specification for the electric field around charges
 * (PRD §9.2). Content follows the viewer design (Figma 43:25987).
 */
export const electricFieldExample: VisualizationSpecInput = {
  schema_version: "1.1",
  id: "example-electric-field",
  title: "Electric field around charges",
  concept_id: "electric-field",
  template: { id: "electric-field", version: "1.0" },
  renderer: "2d",
  metadata: {
    subject: "Electromagnetism",
    concept: "Electric field — dipole",
    summary: "Field lines around point charges, showing direction and relative strength.",
    source: { kind: "example", prompt: "Show the electric field around a positive and a negative charge." },
    renderer_choice: {
      requested: "3d",
      reason: "You asked for 3D. This concept is shown in 2D because field lines read more clearly in a plane.",
    },
    fidelity: { level: "illustrative", badge: "Illustrative" },
  },
  scene: {
    kind: "2d",
    units: "relative",
    bounds: [-4, -3.7, 4, 3.7],
    background: "grid",
    grid_step: 0.25,
  },
  objects: [
    {
      id: "q-pos",
      type: "charge",
      name: "+q · Positive charge",
      description: "A source of the field. Field lines start here and point away from it.",
      properties: { charge: 1, position: [-0.86, 0], radius: 0.17 },
      facts: [
        { label: "Type", value: "Point charge" },
        { label: "Charge", value: "+1 (relative)" },
        { label: "Field", value: "Points outward" },
      ],
    },
    {
      id: "q-neg",
      type: "charge",
      name: "−q · Negative charge",
      description: "A sink of the field. Field lines arrive here and point toward it.",
      properties: { charge: -1, position: [0.86, 0], radius: 0.17 },
      facts: [
        { label: "Type", value: "Point charge" },
        { label: "Charge", value: "−1 (relative)" },
        { label: "Field", value: "Points inward" },
      ],
    },
    {
      id: "q-pos-2",
      type: "charge",
      name: "+q · Second positive charge",
      description: "A second source. With two like charges the lines bend away from each other and never meet.",
      properties: { charge: 1, position: [0.86, 0], radius: 0.17 },
      initially_visible: false,
      facts: [
        { label: "Type", value: "Point charge" },
        { label: "Charge", value: "+1 (relative)" },
        { label: "Field", value: "Points outward" },
      ],
    },
    {
      id: "field-lines",
      type: "field_lines",
      name: "Field lines",
      description:
        "Each line follows the direction a small positive test charge would be pushed. Lines never cross.",
      style: { role: "secondary" },
      facts: [
        { label: "Type", value: "Field visualization" },
        { label: "Shows", value: "Direction of the force" },
      ],
    },
    {
      id: "direction-arrows",
      type: "direction_arrows",
      name: "Direction arrows",
      description: "Arrows along each line point from positive toward negative, the way the field acts.",
      style: { role: "secondary" },
      facts: [{ label: "Type", value: "Direction marker" }],
    },
  ],
  relationships: [
    { id: "field-from-pos", type: "acts_on", from: "q-pos", to: "field-lines" },
    { id: "field-from-neg", type: "acts_on", from: "q-neg", to: "field-lines" },
  ],
  behaviors: [
    {
      id: "field",
      type: "vector_field",
      targets: ["field-lines", "direction-arrows"],
      params: { field: "electric", sources: ["q-pos", "q-neg", "q-pos-2"], lines_per_unit_charge: 14, flow: true },
    },
  ],
  animations: [{ id: "flow", behavior_ids: ["field"], duration: { kind: "fixed", seconds: 3 } }],
  interactions: {
    labels: { toggle: true, default_visible: true },
    camera: { orbit: false, zoom: true, pan: true },
    parameters: [
      {
        id: "arrangement",
        kind: "choice",
        label: "Arrangement",
        default: "dipole",
        caption: "Point charges in a plane",
        options: [
          { value: "single", label: "Single", objects: { "q-neg": { visible: false }, "q-pos-2": { visible: false } } },
          { value: "dipole", label: "Dipole", objects: { "q-neg": { visible: true }, "q-pos-2": { visible: false } } },
          { value: "like", label: "Like charges", objects: { "q-neg": { visible: false }, "q-pos-2": { visible: true } } },
        ],
      },
    ],
  },
  labels: [
    { id: "label-pos", target: "q-pos", text: "Positive charge", side: "left" },
    { id: "label-neg", target: "q-neg", text: "Negative charge", side: "right" },
    { id: "label-pos-2", target: "q-pos-2", text: "Positive charge", side: "right" },
  ],
  learning_stages: [
    {
      id: "single",
      short_title: "Single",
      title: "One charge on its own",
      explanation:
        "A single positive charge pushes a positive test charge straight away from it, so the field lines point outward in every direction.",
      playback: { mode: "loop", start: 0, end: 1 },
      parameters: { arrangement: "single" },
      focus: ["q-pos"],
    },
    {
      id: "opposite",
      short_title: "Opposite",
      title: "Add an opposite charge",
      explanation:
        "With a negative charge nearby, the field lines now start on the positive charge and end on the negative one.",
      playback: { mode: "loop", start: 0, end: 1 },
      parameters: { arrangement: "dipole" },
      focus: ["q-pos", "q-neg"],
    },
    {
      id: "direction",
      short_title: "Direction",
      title: "Follow the arrows",
      explanation:
        "The arrows show which way a small positive test charge would be pushed: away from + and toward −. Two field lines never cross.",
      playback: { mode: "loop", start: 0, end: 1 },
      parameters: { arrangement: "dipole" },
      focus: ["direction-arrows"],
    },
    {
      id: "strength",
      short_title: "Strength",
      title: "Where the field is strong",
      explanation:
        "Lines crowd together where the field is strong, near the charges and between them, and spread apart where it is weak.",
      playback: { mode: "loop", start: 0, end: 1 },
      parameters: { arrangement: "dipole" },
      focus: ["field-lines"],
    },
  ],
  request_coverage: [
    {
      request: "the field around a positive and a negative charge",
      essential: true,
      status: "provided",
      capabilities: ["field.lines", "field.arrangements", "field.direction"],
      provided_by: ["electric-field"],
    },
  ],
  assumptions: [
    "Charges are fixed points in a vacuum.",
    "The field is shown in one plane; the real field is three-dimensional.",
    "Line spacing shows relative strength, not an exact value.",
  ],
  limitations: ["Point charges in a vacuum, shown in a 2D plane. Line density is illustrative."],
};
