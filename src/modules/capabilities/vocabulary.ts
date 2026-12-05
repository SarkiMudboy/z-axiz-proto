/**
 * The fixed capability vocabulary (PRD §21.1). A capability is a named
 * learning feature. Templates and modules declare the capabilities they
 * provide; the AI maps a student's requests onto these IDs and can never
 * create new ones. A request that maps to no ID here is unsupported.
 *
 * Some IDs are listed even though nothing provides them yet (for example
 * `field.equipotential`). Naming them lets the AI map such requests precisely,
 * so the coverage report can say exactly what isn't available.
 *
 * Order is stable: it is serialised into AI prompt context, and a stable
 * prefix keeps provider prompt caches warm.
 */
import { z } from "zod";

export const CAPABILITIES = {
  // General
  "structure.parts": { name: "Labelled parts", description: "Named, selectable parts with short explanations." },
  "process.stages": { name: "Step-by-step stages", description: "The process split into learning stages the student steps through." },

  // Engines
  "motion.piston_crank": { name: "Piston and crankshaft motion", description: "The crankshaft turns and drives the piston up and down through the connecting rod." },
  "flow.gas": { name: "Gas flow", description: "Where fresh mixture and burnt gas are, and which way they move, through the cycle." },
  "process.combustion": { name: "Combustion", description: "The spark and the burning mixture during the power stroke." },
  "mechanism.valve_timing": { name: "Valve and port timing", description: "When valves or ports open and close during the cycle." },
  "flow.fuel": { name: "Fuel flow and injection", description: "How fuel reaches the engine, through an injector or carburettor." },
  "thermal.temperature": { name: "Temperature", description: "Where the engine is hotter or cooler through the cycle." },

  // Electric fields
  "field.lines": { name: "Field lines", description: "Electric field lines around point charges." },
  "field.direction": { name: "Field direction", description: "Arrows or moving markers showing which way the field points." },
  "field.arrangements": { name: "Charge arrangements", description: "Switching between single, opposite and like charges." },
  "field.line_density": { name: "Field-line density control", description: "A control for how many field lines are drawn." },
  "field.equipotential": { name: "Equipotential lines", description: "Lines of equal electric potential." },
  "field.potential_map": { name: "Potential map", description: "Electric potential shown as a colour map." },

  // Pendulum
  "motion.pendulum": { name: "Pendulum swing", description: "A simple pendulum swinging about its pivot." },
  "readout.period": { name: "Period readout", description: "The calculated period shown as a live value." },
  "control.pendulum_parameters": { name: "Length and amplitude controls", description: "Sliders for the pendulum's length and starting angle." },

  // Interaction
  "interaction.drag_objects": { name: "Dragging objects", description: "Moving objects in the scene by dragging them." },
} as const satisfies Record<string, { name: string; description: string }>;

export type CapabilityId = keyof typeof CAPABILITIES;

const IDS = Object.keys(CAPABILITIES) as [CapabilityId, ...CapabilityId[]];
export const CapabilityId = z.enum(IDS);

export const capabilityName = (id: CapabilityId): string => CAPABILITIES[id].name;
