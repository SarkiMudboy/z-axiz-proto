/**
 * Versioned template interfaces (PRD §21.4). An interface is the contract a
 * template exposes to modules:
 *  - roles: named slots bound to scene objects of allowed component types;
 *  - signals: deterministic values the template provides to modules.
 *
 * Modules meet templates only here. A module never imports a template, and a
 * template never imports a module. A breaking change to roles or signals
 * needs a new major version.
 */
import { z } from "zod";

export type RoleDefinition = {
  /** Component types that may fill the role. */
  types: readonly string[];
  /** The role takes a list of objects rather than exactly one. */
  many?: boolean;
  /** The role may be left unbound. */
  optional?: boolean;
};

export type InterfaceDefinition = {
  id: string;
  /** Major version. */
  version: number;
  description: string;
  roles: Readonly<Record<string, RoleDefinition>>;
  /** Signals every template implementing the interface provides. */
  signals: readonly string[];
};

export const InterfaceRef = z.object({ id: z.string().min(1), version: z.number().int().min(1) }).strict();
export type InterfaceRef = z.infer<typeof InterfaceRef>;

export const interfaceKey = (ref: InterfaceRef) => `${ref.id}@${ref.version}`;

const DEFINITIONS: readonly InterfaceDefinition[] = [
  {
    id: "engine.crank_train",
    version: 1,
    description: "The crankshaft, connecting rod, piston and the cylinder they run in.",
    roles: {
      crank: { types: ["crankshaft"] },
      rod: { types: ["connecting_rod"] },
      piston: { types: ["piston"] },
      cylinder: { types: ["cylinder"] },
    },
    signals: ["cycle_phase"],
  },
  {
    id: "engine.gas_volumes",
    version: 1,
    description: "The spaces gas occupies: the combustion chamber above the piston and the crankcase below it.",
    roles: {
      chamber: { types: ["cylinder"] },
      crankcase: { types: ["crankcase"] },
    },
    signals: ["cycle_phase"],
  },
  {
    id: "engine.ports",
    version: 1,
    description: "Openings gas passes through: exhaust and transfer ports, and the intake.",
    roles: {
      exhaust_port: { types: ["exhaust_port"] },
      transfer_port: { types: ["transfer_port"] },
      intake: { types: ["reed_valve"], optional: true },
    },
    signals: ["cycle_phase"],
  },
  {
    id: "engine.combustion_chamber",
    version: 1,
    description: "The chamber where the mixture burns, and the spark plug that ignites it.",
    roles: {
      chamber: { types: ["cylinder"] },
      spark_plug: { types: ["spark_plug"] },
    },
    signals: ["cycle_phase"],
  },
];

const byKey = new Map(DEFINITIONS.map((d) => [interfaceKey(d), d]));

export function getInterface(ref: InterfaceRef): InterfaceDefinition | undefined {
  return byKey.get(interfaceKey(ref));
}

export function listInterfaces(): readonly InterfaceDefinition[] {
  return DEFINITIONS;
}
