/**
 * Visualization Specification v1 — the contract between generation and the
 * visualization engine (PRD §10, CLAUDE.md §6).
 *
 * - Renderer-independent: it describes concepts, components, behaviours and
 *   learning stages, never Three.js or SVG details.
 * - Zod is the source of truth. TypeScript types are inferred from it and
 *   `schemas/visualization-spec.v1.json` is generated from it (PRD §20.2).
 * - The schema checks structure and value ranges. Cross-references and
 *   template rules are checked by `validation/validate.ts`.
 */
import { z } from "zod";
import { CapabilityId } from "@/modules/capabilities/vocabulary";

/**
 * 1.1 adds `modules`, `request_coverage` and the fidelity levels of PRD §21.8.
 * Every new field has a default, so 1.0 specifications remain valid.
 */
export const SCHEMA_VERSION = "1.1";
/** Major versions this build can render (PRD §10.5). */
export const SUPPORTED_MAJOR_VERSIONS = [1] as const;

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

export const Id = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Use lowercase letters, digits, '-' or '_'");

const Text = (max: number) => z.string().trim().min(1).max(max);
const Finite = z.number();
export const Vec2 = z.tuple([Finite, Finite]);
export const Vec3 = z.tuple([Finite, Finite, Finite]);
const Fraction = z.number().min(0).max(1);

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export const Renderer = z.enum(["2d", "3d"]);
export const RendererChoice = z.enum(["auto", "2d", "3d"]);

export const Source = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("example"),
    prompt: Text(500),
  }),
  z.object({
    kind: z.literal("text"),
    prompt: Text(500),
    instruction: Text(500).optional(),
  }),
  z.object({
    kind: z.literal("image"),
    filename: Text(255),
    /** ID of an `image` asset showing the upload thumbnail. */
    thumbnail_asset_id: Id.optional(),
    instruction: Text(500).optional(),
  }),
]);

export const Metadata = z.object({
  subject: Text(60),
  concept: Text(120),
  summary: Text(400),
  source: Source,
  /** What the user asked for and why the renderer differs, if it does. */
  renderer_choice: z
    .object({
      requested: RendererChoice,
      reason: Text(240).optional(),
    })
    .optional(),
  /** How faithful the model is. Shown as the canvas badge on mobile. */
  fidelity: z.object({
    /** `ideal_model` is the 1.0 name for `educational`, accepted for stored specs. */
    level: z.enum(["illustrative", "educational", "physics_based", "ideal_model"]),
    badge: Text(24),
  }),
  created_at: z.iso.datetime().optional(),
});

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export const Scene2D = z.object({
  kind: z.literal("2d"),
  units: z.enum(["m", "relative"]),
  /** Visible world rectangle, y up: [x_min, y_min, x_max, y_max]. */
  bounds: z.tuple([Finite, Finite, Finite, Finite]),
  background: z.enum(["grid", "plain"]),
  /** Grid spacing in world units. */
  grid_step: z.number().positive().optional(),
});

export const Scene3D = z.object({
  kind: z.literal("3d"),
  units: z.enum(["m", "relative"]),
  camera: z.object({
    position: Vec3,
    target: Vec3,
    fov_deg: z.number().min(15).max(75),
  }),
  background: z.enum(["grid_floor", "plain"]),
});

export const Scene = z.discriminatedUnion("kind", [Scene2D, Scene3D]);

// ---------------------------------------------------------------------------
// Objects, relationships, labels, assets
// ---------------------------------------------------------------------------

export const PropertyValue = z.union([Finite, z.string().max(120), z.boolean(), Vec2, Vec3]);

export const VisualObject = z.object({
  id: Id,
  /** Component type. Must be declared by the template (TP-04). */
  type: Id,
  name: Text(60),
  description: Text(400),
  /** Component configuration, validated by the template (TP-05). */
  properties: z.record(Id, PropertyValue).default({}),
  style: z
    .object({
      role: z.enum(["primary", "secondary", "accent", "muted", "guide"]).default("primary"),
      cut_away: z.boolean().optional(),
    })
    .default({ role: "primary" }),
  /** Hidden until a stage or parameter shows it. */
  initially_visible: z.boolean().default(true),
  selectable: z.boolean().default(true),
  /** Rows in the "Selected" panel, e.g. TYPE / Moving part. */
  facts: z
    .array(z.object({ label: Text(24), value: Text(60) }))
    .max(6)
    .default([]),
  asset_id: Id.optional(),
});

export const Relationship = z.object({
  id: Id,
  type: z.enum(["attached_to", "connected_to", "drives", "slides_in", "acts_on"]),
  from: Id,
  to: Id,
  description: Text(200).optional(),
});

export const Label = z.object({
  id: Id,
  target: Id,
  text: Text(40),
  /** Named point on the target, e.g. "counterweight". Template-defined. */
  anchor: Id.optional(),
  side: z.enum(["left", "right", "auto"]).default("auto"),
});

export const Asset = z.object({
  id: Id,
  kind: z.enum(["gltf", "image"]),
  /** Storage key or same-origin path. Signed URLs are never stored (§20.7). */
  ref: Text(400),
  description: Text(200),
  required: z.boolean().default(true),
});

// ---------------------------------------------------------------------------
// Behaviours — a closed registry of trusted implementations (RE-12, §10.3)
// ---------------------------------------------------------------------------

const Targets = z.array(Id).min(1).max(12);

export const HarmonicMotion = z.object({
  id: Id,
  type: z.literal("harmonic_motion"),
  targets: Targets,
  params: z.object({
    /** Pivot-to-centre-of-mass length. */
    length_m: z.number().min(0.05).max(10),
    /** Starting angular displacement. */
    amplitude_deg: z.number().min(0).max(30),
    gravity_ms2: z.number().min(0.1).max(30).default(9.81),
    model: z.literal("small_angle"),
  }),
});

export const Rotation = z.object({
  id: Id,
  type: z.literal("rotation"),
  targets: Targets,
  params: z.object({
    axis: z.enum(["x", "y", "z"]),
    /** Rotation at 1× playback, in revolutions per animation cycle. */
    revolutions_per_cycle: z.number().min(0.1).max(10),
    direction: z.enum(["cw", "ccw"]),
    /** Crank angle (degrees after top dead centre) at cycle start. */
    start_angle_deg: z.number().min(0).max(360).default(0),
  }),
});

export const SliderCrank = z.object({
  id: Id,
  type: z.literal("slider_crank"),
  /** [piston, connecting rod] */
  targets: z.tuple([Id, Id]),
  params: z.object({
    /** The rotation behaviour that drives the crank. */
    driver: Id,
    crank_radius: z.number().positive().max(10),
    rod_length: z.number().positive().max(20),
  }),
});

export const VectorField = z.object({
  id: Id,
  type: z.literal("vector_field"),
  /** The field-lines object (and optionally a direction-arrows object). */
  targets: Targets,
  params: z.object({
    field: z.literal("electric"),
    /** Charge objects that create the field. */
    sources: z.array(Id).min(1).max(6),
    /** Field lines leaving a charge of magnitude 1. */
    lines_per_unit_charge: z.number().int().min(4).max(24),
    /** Animate markers along the lines to show direction. */
    flow: z.boolean().default(true),
  }),
});

export const Visibility = z.object({
  id: Id,
  type: z.literal("visibility"),
  targets: Targets,
  params: z.object({
    /** Targets are shown only during these stages. */
    stages: z.array(Id).min(1),
  }),
});

export const Behavior = z.discriminatedUnion("type", [
  HarmonicMotion,
  Rotation,
  SliderCrank,
  VectorField,
  Visibility,
]);

export const BEHAVIOR_TYPES = Behavior.options.map((o) => o.shape.type.value);

// ---------------------------------------------------------------------------
// Animation, interactions, learning stages
// ---------------------------------------------------------------------------

export const Animation = z.object({
  id: Id,
  /** Behaviours or module instances this animation drives. */
  behavior_ids: z.array(Id).min(1),
  /** One cycle at 1× speed. A pendulum cycle is its period. */
  duration: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("fixed"), seconds: z.number().min(0.5).max(60) }),
    z.object({ kind: z.literal("behavior_period"), behavior_id: Id }),
  ]),
  autoplay: z.boolean().default(true),
  playback_rates: z
    .array(z.union([z.literal(0.25), z.literal(0.5), z.literal(1), z.literal(2)]))
    .min(1)
    .default([0.25, 0.5, 1, 2]),
});

/** Points a control at a behaviour parameter. */
const ParamTarget = z.object({ behavior_id: Id, param: Id });

export const RangeParameter = z.object({
  id: Id,
  kind: z.literal("range"),
  label: Text(32),
  target: ParamTarget,
  min: Finite,
  max: Finite,
  step: z.number().positive(),
  default: Finite,
  unit: z.string().max(8).default(""),
  /** Digits after the decimal point in the readout. */
  precision: z.number().int().min(0).max(3).default(0),
});

/** A named preset that changes object properties and visibility. */
export const ChoiceParameter = z.object({
  id: Id,
  kind: z.literal("choice"),
  label: Text(32),
  default: Id,
  options: z
    .array(
      z.object({
        value: Id,
        label: Text(24),
        /** Per-object overrides applied when this option is chosen. */
        objects: z
          .record(
            Id,
            z.object({
              visible: z.boolean().optional(),
              properties: z.record(Id, PropertyValue).optional(),
            }),
          )
          .default({}),
      }),
    )
    .min(2)
    .max(4),
  caption: Text(80).optional(),
});

export const Parameter = z.discriminatedUnion("kind", [RangeParameter, ChoiceParameter]);

export const Interactions = z.object({
  labels: z.object({ toggle: z.boolean(), default_visible: z.boolean() }),
  camera: z.object({ orbit: z.boolean(), zoom: z.boolean(), pan: z.boolean() }),
  parameters: z.array(Parameter).max(4).default([]),
  /** Read-only values derived from parameters, e.g. the pendulum period. */
  readouts: z
    .array(
      z.object({
        id: Id,
        label: Text(24),
        quantity: z.enum(["pendulum_period"]),
        behavior_id: Id,
        note: Text(80).optional(),
      }),
    )
    .max(2)
    .default([]),
});

export const StagePlayback = z.discriminatedUnion("mode", [
  /** Part of one continuous cycle; the stage follows playback. */
  z.object({ mode: z.literal("segment"), start: Fraction, end: Fraction }),
  /** Loops within a range of the cycle. */
  z.object({ mode: z.literal("loop"), start: Fraction, end: Fraction }),
  /** Frozen at one phase of the cycle. */
  z.object({ mode: z.literal("hold"), at: Fraction }),
]);

export const LearningStage = z.object({
  id: Id,
  /** Short name in the stage track, e.g. "Power". */
  short_title: Text(16),
  title: Text(60),
  explanation: Text(320),
  playback: StagePlayback,
  /** Objects emphasised during the stage. */
  focus: z.array(Id).max(6).default([]),
  /** Parameter values applied while the stage is active. */
  parameters: z.record(Id, z.union([Finite, Id])).default({}),
  /** Objects or module instances shown or hidden while the stage is active. */
  visibility: z.record(Id, z.boolean()).default({}),
});

// ---------------------------------------------------------------------------
// Modules and request coverage (PRD §10.6, §10.7)
// ---------------------------------------------------------------------------

const ConfigValue = z.union([Finite, z.string().max(120), z.boolean(), z.array(z.union([Finite, z.string().max(60)])).max(12)]);

/** One module instance: a registered module, its configuration and its bindings. */
export const ModuleInstance = z.object({
  /** Unique within the spec; shares the namespace of object IDs. */
  id: Id,
  module: z.object({ id: Id, version: z.string().regex(/^\d+\.\d+$/) }),
  /** Validated against the module version's own configuration schema. */
  config: z.record(Id, ConfigValue).default({}),
  /** Role → object ID, or a list of object IDs for multi-object roles. */
  bindings: z.record(Id, z.union([Id, z.array(Id).min(1).max(12)])).default({}),
});

/** How one requested feature was handled. */
export const RequestCoverage = z.object({
  /** The feature in short plain language, e.g. "gas flow". */
  request: Text(80),
  /** Whether it is the main point of the request. */
  essential: z.boolean(),
  status: z.enum(["provided", "partial", "unsupported"]),
  capabilities: z.array(CapabilityId).max(6).default([]),
  /** The template ID or module instance IDs that provide it. */
  provided_by: z.array(Id).max(6).default([]),
  /** Student-facing reason; required for partial and unsupported. */
  explanation: Text(200).optional(),
});

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------

export const VisualizationSpec = z.object({
  schema_version: z.string().regex(/^\d+\.\d+$/),
  id: Id,
  title: Text(80),
  concept_id: Id,
  template: z.object({ id: Id, version: z.string().regex(/^\d+\.\d+$/) }),
  renderer: Renderer,
  metadata: Metadata,
  scene: Scene,
  objects: z.array(VisualObject).min(1).max(40),
  relationships: z.array(Relationship).max(40).default([]),
  modules: z.array(ModuleInstance).max(8).default([]),
  behaviors: z.array(Behavior).max(20).default([]),
  animations: z.array(Animation).max(4).default([]),
  interactions: Interactions,
  labels: z.array(Label).max(40).default([]),
  learning_stages: z.array(LearningStage).min(1).max(8),
  assets: z.array(Asset).max(10).default([]),
  request_coverage: z.array(RequestCoverage).max(12).default([]),
  assumptions: z.array(Text(200)).max(8).default([]),
  limitations: z.array(Text(200)).min(1).max(8),
});

export type VisualizationSpec = z.infer<typeof VisualizationSpec>;
export type VisualizationSpecInput = z.input<typeof VisualizationSpec>;
export type VisualObject = z.infer<typeof VisualObject>;
export type Behavior = z.infer<typeof Behavior>;
export type BehaviorType = Behavior["type"];
export type LearningStage = z.infer<typeof LearningStage>;
export type Parameter = z.infer<typeof Parameter>;
export type RangeParameter = z.infer<typeof RangeParameter>;
export type ChoiceParameter = z.infer<typeof ChoiceParameter>;
export type Label = z.infer<typeof Label>;
export type PropertyValue = z.infer<typeof PropertyValue>;
export type Scene2D = z.infer<typeof Scene2D>;
export type Scene3D = z.infer<typeof Scene3D>;
export type ModuleInstance = z.infer<typeof ModuleInstance>;
export type RequestCoverage = z.infer<typeof RequestCoverage>;
