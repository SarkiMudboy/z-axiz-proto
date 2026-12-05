import type { VisualizationSpecInput } from "@/modules/visualization/specification/schema";

/**
 * Hand-authored specification for the simple pendulum (PRD §9.3).
 * Content follows the viewer design (Figma 43:26311).
 */
export const simplePendulumExample: VisualizationSpecInput = {
  schema_version: "1.1",
  id: "example-simple-pendulum",
  title: "Simple pendulum",
  concept_id: "simple-pendulum",
  template: { id: "simple-pendulum", version: "1.0" },
  renderer: "2d",
  metadata: {
    subject: "Mechanics",
    concept: "Simple pendulum",
    summary: "An idealised pendulum swinging under gravity, with adjustable length and amplitude.",
    source: { kind: "example", prompt: "Show how a simple pendulum swings." },
    renderer_choice: { requested: "auto" },
    fidelity: { level: "educational", badge: "Ideal model" },
  },
  scene: {
    kind: "2d",
    units: "m",
    bounds: [-1.2, -2.12, 1.2, 0.25],
    background: "grid",
    grid_step: 0.1,
  },
  objects: [
    {
      id: "pivot",
      type: "pivot",
      name: "Pivot",
      description: "The fixed point the arm hangs from. It doesn't move; everything swings about it.",
      properties: { position: [0, 0] },
      facts: [
        { label: "Type", value: "Fixed point" },
        { label: "Motion", value: "None" },
      ],
    },
    {
      id: "arm",
      type: "arm",
      name: "Arm",
      description: "A rigid, massless rod joining the pivot to the bob. Its length sets the period.",
      facts: [
        { label: "Type", value: "Rigid rod" },
        { label: "Motion", value: "Swings about the pivot" },
      ],
    },
    {
      id: "bob",
      type: "bob",
      name: "Bob",
      description:
        "The mass at the end of the arm. For an ideal pendulum its mass doesn't change the period; only the length does.",
      properties: { radius_m: 0.07 },
      facts: [
        { label: "Type", value: "Point mass" },
        { label: "Motion", value: "Swings about the pivot" },
      ],
    },
    {
      id: "equilibrium",
      type: "equilibrium_line",
      name: "Equilibrium line",
      description: "Where the bob hangs at rest, straight below the pivot. The swing is centred on this line.",
      style: { role: "guide" },
      facts: [{ label: "Type", value: "Reference line" }],
    },
    {
      id: "amplitude",
      type: "amplitude_indicator",
      name: "Amplitude",
      description: "The largest angle the arm makes with the equilibrium line. Released from rest, the swing never goes past it.",
      style: { role: "accent" },
      facts: [{ label: "Type", value: "Angle" }],
    },
  ],
  relationships: [
    { id: "arm-pivot", type: "attached_to", from: "arm", to: "pivot" },
    { id: "bob-arm", type: "attached_to", from: "bob", to: "arm" },
  ],
  behaviors: [
    {
      id: "oscillation",
      type: "harmonic_motion",
      targets: ["arm", "bob", "amplitude"],
      params: { length_m: 1, amplitude_deg: 10, gravity_ms2: 9.81, model: "small_angle" },
    },
  ],
  animations: [{ id: "cycle", behavior_ids: ["oscillation"], duration: { kind: "behavior_period", behavior_id: "oscillation" } }],
  interactions: {
    labels: { toggle: true, default_visible: true },
    camera: { orbit: false, zoom: true, pan: true },
    parameters: [
      {
        id: "length",
        kind: "range",
        label: "Length",
        target: { behavior_id: "oscillation", param: "length_m" },
        min: 0.25,
        max: 2,
        step: 0.05,
        default: 1,
        unit: "m",
        precision: 2,
      },
      {
        id: "amplitude_deg",
        kind: "range",
        label: "Amplitude",
        target: { behavior_id: "oscillation", param: "amplitude_deg" },
        min: 2,
        max: 15,
        step: 1,
        default: 10,
        unit: "°",
      },
    ],
    readouts: [
      {
        id: "period",
        label: "Period",
        quantity: "pendulum_period",
        behavior_id: "oscillation",
        note: "Small-angle approximation · g = 9.81 m/s²",
      },
    ],
  },
  labels: [
    { id: "label-pivot", target: "pivot", text: "Pivot" },
    { id: "label-bob", target: "bob", text: "Bob" },
    { id: "label-equilibrium", target: "equilibrium", text: "Equilibrium" },
  ],
  learning_stages: [
    {
      id: "at-rest",
      short_title: "At rest",
      title: "At rest",
      explanation:
        "Hanging straight down, the bob sits on the equilibrium line. Gravity and the pull of the arm balance, so nothing moves.",
      playback: { mode: "hold", at: 0.25 },
      focus: ["equilibrium"],
    },
    {
      id: "pulled-aside",
      short_title: "Pulled aside",
      title: "Pulled aside",
      explanation:
        "Pulled out to the amplitude and held, the bob is higher than before, so it has gained potential energy. Gravity now pulls it back toward equilibrium.",
      playback: { mode: "hold", at: 0 },
      focus: ["amplitude", "bob"],
    },
    {
      id: "swing",
      short_title: "Swing",
      title: "The swing",
      explanation:
        "Released, the bob swaps potential and kinetic energy, moving fastest as it passes the bottom of its swing.",
      playback: { mode: "loop", start: 0, end: 1 },
      focus: ["bob"],
    },
    {
      id: "period",
      short_title: "Period",
      title: "One full period",
      explanation:
        "Out and back again takes one period. It depends only on the length and gravity, T ≈ 2π√(L/g), not on the mass or, for small swings, the amplitude.",
      playback: { mode: "loop", start: 0, end: 1 },
      focus: ["arm"],
    },
  ],
  request_coverage: [
    {
      request: "how a simple pendulum swings",
      essential: true,
      status: "provided",
      capabilities: ["motion.pendulum", "readout.period", "control.pendulum_parameters"],
      provided_by: ["simple-pendulum"],
    },
  ],
  assumptions: [
    "The bob is a point mass on a rigid, massless arm.",
    "No friction at the pivot and no air resistance.",
    "Small angles: the period formula is within 0.5% of the exact value up to 15°.",
  ],
  limitations: ["Ideal pendulum: no friction or air resistance, small-angle approximation."],
};
