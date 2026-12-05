import type { VisualizationSpecInput } from "@/modules/visualization/specification/schema";

/**
 * Test fixture: the original 1.0 engine specification (template
 * two-stroke-engine@1.0, rotation + slider_crank behaviours, gas objects).
 * Kept to prove stored 1.0 specifications still validate and render (§21.6).
 * Content follows the viewer design (Figma 43:20944).
 *
 * The cycle starts at bottom dead centre (crank 180°) so the stages run
 * Upstroke → Power → Exhaust → Transfer. Stage boundaries are crank angles:
 *   upstroke 180→360°, power 0→100° (exhaust port opens),
 *   exhaust 100→120° (transfer port opens), transfer 120→180°.
 * As fractions of the cycle: f = (angle − 180°) / 360°.
 */
export const twoStrokeEngineExampleV1_0: VisualizationSpecInput = {
  schema_version: "1.0",
  id: "example-two-stroke-engine",
  title: "Two-stroke engine",
  concept_id: "two-stroke-engine",
  template: { id: "two-stroke-engine", version: "1.0" },
  renderer: "3d",
  metadata: {
    subject: "Mechanics",
    concept: "Two-stroke engine",
    summary: "A cut-away piston-ported two-stroke engine running through one full cycle.",
    source: {
      kind: "image",
      filename: "engine-diagram.png",
      thumbnail_asset_id: "source-thumbnail",
      instruction: "Explain how this engine works.",
    },
    renderer_choice: { requested: "auto" },
    fidelity: { level: "illustrative", badge: "Illustrative" },
  },
  scene: {
    kind: "3d",
    units: "relative",
    camera: { position: [4.6, 3.4, 7.4], target: [0, 0.95, 0], fov_deg: 32 },
    background: "grid_floor",
  },
  objects: [
    {
      id: "spark-plug",
      type: "spark_plug",
      name: "Spark plug",
      description: "Fires a spark across its electrodes to ignite the compressed fuel–air mixture.",
      facts: [
        { label: "Type", value: "Fixed part" },
        { label: "Role", value: "Ignites the mixture" },
      ],
    },
    {
      id: "cylinder",
      type: "cylinder",
      name: "Cylinder",
      description: "The finned barrel the piston slides in. Its top forms the combustion chamber; the fins shed heat.",
      properties: { bore: 1, height: 2.05, fins: 9 },
      style: { role: "secondary", cut_away: true },
      facts: [
        { label: "Type", value: "Fixed part" },
        { label: "Contains", value: "Piston, combustion chamber" },
      ],
    },
    {
      id: "piston",
      type: "piston",
      name: "Piston",
      description:
        "Slides up and down inside the cylinder. As it moves, it opens and closes the ports, so it also does the job of a valve.",
      properties: { height: 0.7, pin_to_crown: 0.42 },
      facts: [
        { label: "Type", value: "Moving part" },
        { label: "Motion", value: "Up and down" },
        { label: "Connected to", value: "Connecting rod" },
      ],
    },
    {
      id: "connecting-rod",
      type: "connecting_rod",
      name: "Connecting rod",
      description: "Links the piston to the crankshaft, turning the piston's up-and-down motion into rotation.",
      facts: [
        { label: "Type", value: "Moving part" },
        { label: "Motion", value: "Swings and slides" },
        { label: "Connected to", value: "Piston, crankshaft" },
      ],
    },
    {
      id: "crankshaft",
      type: "crankshaft",
      name: "Crankshaft",
      description: "Turns once per cycle. Its counterweight balances the piston and rod as they move.",
      properties: { web_radius: 0.62 },
      facts: [
        { label: "Type", value: "Moving part" },
        { label: "Motion", value: "Rotates" },
        { label: "Connected to", value: "Connecting rod" },
      ],
    },
    {
      id: "crankcase",
      type: "crankcase",
      name: "Crankcase",
      description:
        "The sealed chamber under the piston. As the piston comes down it squeezes the fresh charge here, ready to push it up through the transfer port.",
      style: { role: "secondary", cut_away: true },
      facts: [
        { label: "Type", value: "Sealed chamber" },
        { label: "Role", value: "Pre-compresses the charge" },
      ],
    },
    {
      id: "transfer-port",
      type: "transfer_port",
      name: "Transfer port",
      description: "A passage from the crankcase into the cylinder. Uncovered by the piston, it lets fresh mixture flow up.",
      properties: { opens_deg: 120 },
      facts: [
        { label: "Type", value: "Passage" },
        { label: "Opens", value: "120° after top" },
      ],
    },
    {
      id: "exhaust-port",
      type: "exhaust_port",
      name: "Exhaust port",
      description: "An opening in the cylinder wall. The piston uncovers it first, so burnt gas can escape before fresh charge arrives.",
      properties: { opens_deg: 100 },
      facts: [
        { label: "Type", value: "Opening" },
        { label: "Opens", value: "100° after top" },
      ],
    },
    {
      id: "reed-valve",
      type: "reed_valve",
      name: "Reed valve",
      description: "A one-way flap on the intake. It opens when crankcase pressure drops and closes when it rises.",
      facts: [
        { label: "Type", value: "One-way valve" },
        { label: "Open when", value: "Crankcase pressure is low" },
      ],
    },
    {
      id: "gas-compression",
      type: "gas",
      name: "Fresh mixture",
      description: "Fuel–air mixture being compressed above the piston.",
      properties: { phase: "compression" },
      selectable: false,
      initially_visible: false,
    },
    {
      id: "gas-intake",
      type: "gas",
      name: "Incoming charge",
      description: "Fresh mixture drawn into the crankcase through the reed valve.",
      properties: { phase: "intake" },
      selectable: false,
      initially_visible: false,
    },
    {
      id: "gas-combustion",
      type: "gas",
      name: "Burning mixture",
      description: "Expanding combustion gas pushing the piston down.",
      properties: { phase: "combustion" },
      selectable: false,
      initially_visible: false,
    },
    {
      id: "gas-exhaust",
      type: "gas",
      name: "Exhaust gas",
      description: "Burnt gas leaving through the exhaust port.",
      properties: { phase: "exhaust" },
      selectable: false,
      initially_visible: false,
    },
    {
      id: "gas-transfer",
      type: "gas",
      name: "Transferred charge",
      description: "Fresh mixture flowing up from the crankcase into the cylinder.",
      properties: { phase: "transfer" },
      selectable: false,
      initially_visible: false,
    },
  ],
  relationships: [
    { id: "piston-in-cylinder", type: "slides_in", from: "piston", to: "cylinder" },
    { id: "rod-to-piston", type: "connected_to", from: "connecting-rod", to: "piston" },
    { id: "rod-to-crank", type: "connected_to", from: "connecting-rod", to: "crankshaft" },
    { id: "crank-drives-rod", type: "drives", from: "crankshaft", to: "connecting-rod" },
    { id: "plug-on-cylinder", type: "attached_to", from: "spark-plug", to: "cylinder" },
  ],
  behaviors: [
    {
      id: "crank-rotation",
      type: "rotation",
      targets: ["crankshaft"],
      params: { axis: "z", revolutions_per_cycle: 1, direction: "cw", start_angle_deg: 180 },
    },
    {
      id: "piston-motion",
      type: "slider_crank",
      targets: ["piston", "connecting-rod"],
      params: { driver: "crank-rotation", crank_radius: 0.42, rod_length: 1.55 },
    },
    { id: "show-compression", type: "visibility", targets: ["gas-compression"], params: { stages: ["upstroke"] } },
    { id: "show-intake", type: "visibility", targets: ["gas-intake"], params: { stages: ["upstroke"] } },
    { id: "show-combustion", type: "visibility", targets: ["gas-combustion"], params: { stages: ["power"] } },
    { id: "show-exhaust", type: "visibility", targets: ["gas-exhaust"], params: { stages: ["exhaust"] } },
    { id: "show-transfer", type: "visibility", targets: ["gas-transfer"], params: { stages: ["transfer"] } },
  ],
  animations: [
    { id: "cycle", behavior_ids: ["crank-rotation", "piston-motion"], duration: { kind: "fixed", seconds: 4 } },
  ],
  interactions: {
    labels: { toggle: true, default_visible: true },
    camera: { orbit: true, zoom: true, pan: true },
    parameters: [],
  },
  labels: [
    { id: "label-plug", target: "spark-plug", text: "Spark plug", side: "left" },
    { id: "label-cylinder", target: "cylinder", text: "Cylinder (cut away)", anchor: "barrel", side: "left" },
    { id: "label-chamber", target: "cylinder", text: "Combustion chamber", anchor: "chamber", side: "right" },
    { id: "label-piston", target: "piston", text: "Piston", side: "left" },
    { id: "label-exhaust", target: "exhaust-port", text: "Exhaust port", side: "right" },
    { id: "label-transfer", target: "transfer-port", text: "Transfer passage", anchor: "passage", side: "left" },
    { id: "label-rod", target: "connecting-rod", text: "Connecting rod", side: "right" },
    { id: "label-reed", target: "reed-valve", text: "Intake · reed valve", anchor: "intake", side: "left" },
    { id: "label-counterweight", target: "crankshaft", text: "Counterweight", anchor: "counterweight", side: "left" },
    { id: "label-journal", target: "crankshaft", text: "Main journal", anchor: "main_journal", side: "right" },
  ],
  learning_stages: [
    {
      id: "upstroke",
      short_title: "Upstroke",
      title: "Compression and intake",
      explanation:
        "Rising from the bottom, the piston squeezes the fresh mixture above it. Below, crankcase pressure drops, so the reed valve opens and a new charge flows in.",
      playback: { mode: "segment", start: 0, end: 0.5 },
      focus: ["piston", "reed-valve"],
    },
    {
      id: "power",
      short_title: "Power",
      title: "Ignition and power stroke",
      explanation:
        "The spark plug ignites the compressed mixture just before the top. The expanding gas pushes the piston down, turning the crankshaft through the connecting rod.",
      playback: { mode: "segment", start: 0.5, end: 0.7778 },
      focus: ["spark-plug", "piston"],
    },
    {
      id: "exhaust",
      short_title: "Exhaust",
      title: "Exhaust port opens",
      explanation:
        "Near the bottom of its travel the piston uncovers the exhaust port first, and the burnt gas rushes out while it is still under pressure.",
      playback: { mode: "segment", start: 0.7778, end: 0.8333 },
      focus: ["exhaust-port"],
    },
    {
      id: "transfer",
      short_title: "Transfer",
      title: "Transfer and scavenging",
      explanation:
        "Next the transfer port opens. Fresh mixture, squeezed in the crankcase as the piston came down, flows up into the cylinder and pushes out the last of the exhaust.",
      playback: { mode: "segment", start: 0.8333, end: 1 },
      focus: ["transfer-port", "crankcase"],
    },
  ],
  assets: [
    {
      id: "source-thumbnail",
      kind: "image",
      ref: "/figures/engine-section.svg",
      description: "Thumbnail of the uploaded engine diagram.",
      required: false,
    },
  ],
  assumptions: [
    "Port timing is typical rather than from a specific engine: the exhaust port opens 100° and the transfer port 120° after top dead centre.",
    "Gas flow is shown as coloured regions, not simulated.",
    "Ignition is shown at top dead centre; real engines fire a little before it.",
    "Proportions are simplified for clarity.",
  ],
  limitations: ["Illustrative model. Simplified gas flow and timing. Not a full physical simulation."],
};
