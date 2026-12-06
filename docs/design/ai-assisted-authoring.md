# Design: AI-assisted authoring of templates and modules

- **Status:** Draft / proposal (not yet scheduled)
- **Last updated:** 2026-12-06
- **Related:** `docs/design/cloud-registry.md` (where authored artifacts are stored and versioned); CLAUDE.md §7 (templates/modules/capabilities), §7.5 (AI configures and composes modules — it does not write their implementations), §8 (AI service layer); PRD §21–22.

## 1. Why this, instead of a form portal

A module/template is **data** (manifest, config schema, bindings, example) **plus trusted code** (the Three.js/SVG renderer and the deterministic logic). A multi-step web form collects the data and hand-waves the code — which is the part that actually makes a module render. Filling a form does not get a contributor to a working module.

AI-assisted authoring reframes the problem: a contributor **describes intent in natural language** (optionally with a reference image or GLB), and the system drafts the artifact, validates it against the real schemas, previews it live, and lets the human iterate conversationally. It is the natural fit here because **the generation pipeline that already powers student visualizations is the same shape**:

- Today: *intent → a validated Visualization Spec that configures existing modules.*
- Authoring: *intent → a validated **registry artifact** (module manifest / template) that extends the registry.*

Same loop — understand → draft structured output → validate (Zod + `checkManifest`) → bounded-correction retry → preview — with a new output schema.

The structured web form is **not discarded**: it becomes the optional "manual / advanced" view of the same artifact for power users. The AI studio is the primary surface.

## 2. The boundary that shapes the design

The AI can fully author the **data** parts; data validates and can go live immediately (it is JSON checked by `ModuleManifestData` + `checkManifest`). New **behavior code** the AI drafts is a **proposal** that must pass human review + signing before it ships to a viewer — the un-crossable arbitrary-code-execution line (CLAUDE.md §2–3, §7.5).

Therefore AI-assisted authoring is:

- **Immediately safe and instant** for artifacts that **reuse an existing trusted renderer** or **extend an existing template** (data only).
- A **draft-then-review** assistant for genuinely new visuals that need fresh Three.js/SVG.

**V1 targets only the first category.**

## 3. The authoring experience

A focused **authoring studio**: a conversation on the left, a **live preview** of the result on the right, and an editable **structured view** of the artifact beneath. Worked example:

> **Contributor:** "Add a module that shows the spark firing at the plug, just before top dead centre, during the power stroke."
>
> **Assistant** (reading the registry context): "That maps to the `process.combustion` capability. I'll bind the `spark_plug` and `chamber` roles of `engine.combustion_chamber`, read `crank_angle_deg`, and depend on `piston-crank-motion`. Config: ignition advance (° before TDC) and flash duration. Fidelity: illustrative. Sound right?"
>
> **Contributor:** "Yes, advance ~15°."

The assistant drafts the manifest + config schema + bindings + assumptions, runs the real validator (the generate → validate → correct loop), and fills the structured view. For the visual, it **reuses a trusted primitive renderer** (e.g. "emissive pulse at a bound object"), so the preview lights up immediately with no review needed. The contributor iterates — "make it bluer," "fire a touch earlier," "add a glow" — and each turn edits the artifact, re-validates, and re-previews. On approval, **publish** writes the immutable bundle to R2 + a catalog row to Postgres (cloud-registry Phase 1).

## 4. Architecture

### 4.1 Reused (≈90% already built)
| Capability | Existing code |
|---|---|
| Provider-agnostic AI, routing, prompt caching | `src/server/ai/` (`client.ts`, `providers/*`, `types.ts`) |
| Generate → validate → **bounded correction** loop | `src/server/ai/services/generate-specification.ts`, `validate-retry.ts` |
| Registry as model context | `src/server/ai/registry-context.ts` (`PLANNING_CONTEXT`, `templateContext`) |
| Validation target | `ModuleManifestData` + `checkManifest` (`viz-modules/types.ts`, `registry.ts`); `TemplateDefinition`; `z.toJSONSchema` to constrain structured output |
| Live preview | the 2D/3D renderers (`src/renderers/*`) |
| Async + storage + publish | Inngest, R2/Postgres (cloud-registry doc) |

### 4.2 New (the delta to build)
1. **Authoring AI service** — analogous to `generate-specification.ts`, but its output schema is a **module manifest artifact** (or a template artifact), not a Visualization Spec. Prompts carry the full registry context + the chosen artifact's JSON Schema (from `z.toJSONSchema` of `ModuleManifestData` / the template shape). Output is validated with the **same** `checkManifest` logic plus a bounded-correction retry.
2. **Multi-turn authoring session** — a conversational edit model (persisted draft + message history), unlike the current one-shot generation. Each turn produces a new validated artifact revision.
3. **Preview-from-transient-registry harness** — compose an **unregistered, draft** module/template into a real visualization by validating against a *transient* registry (built-ins + the draft). The existing `ValidationRegistries` injection seam (`validateSpecification(input, registries)`) already supports this: tests pass a fixture registry today; the harness passes `built-ins + draft`. The renderer resolves the draft's `implementation_ref` to a trusted primitive renderer (V1) — never to uploaded code.
4. **Publish gate** — data-only artifacts publish immediately; any artifact carrying new behavior code is queued for **review + signing** before it can be resolved at runtime (deferred past V1).

## 5. V1 scope (smallest safe version)

AI-assisted authoring restricted to **data artifacts that reuse existing trusted renderers or extend existing templates**:

- New **modules** whose `implementation_ref` points at an existing, parameterizable trusted renderer (or a small whitelist of reusable primitive renderers).
- New or edited **template** metadata, components (with property JSON Schemas), capability declarations, interfaces implemented.
- New **example specs** and **configuration presets**.

No new runtime code → no review gate → publishes instantly. This removes the manual "edit `registry.ts`, wire the `MODULES_3D` map, update the example, add tests" work currently done by hand, and is a small addition on top of the existing pipeline.

**Out of V1:** net-new visual modules that require fresh Three.js/SVG (those still route to a human / to AI-drafted-code-plus-review until a generic declarative renderer and a primitive library exist).

## 6. Review & approval

Who approves, what gets reviewed, and what the runtime trusts.

### What needs review
- **Data-only artifacts** (manifest, config, bindings, example — the V1 scope that reuses existing trusted renderers): validated by Zod + `checkManifest`; nothing executable is added, so there is **no safety review**. Valid + a correct preview → publish. Solo, these auto-publish.
- **Code-bearing artifacts** (new Three.js/logic for a net-new visual): the only path that **requires review + signing**, because the code runs in a viewer. This is the studio's "Needs review" state.

### What you review
- **Data artifact:** sanity — does the preview look right, are the bindings/capabilities sensible. Approve = publish (one action).
- **Code artifact:** read the **actual code diff** for safety and quality (a code review, not a one-click button), with the preview beside it. Approving **signs** the version.

### State machine
```
draft ──submit──▶ in_review ──approve──▶ (sign) ──▶ published
  ▲                   │
  └──request changes──┘        (reject = archived, with a reason)
```
- **Approve** → mark approved, sign, freeze the bundle to R2, insert the catalog row (status `published`), invalidate caches.
- **Request changes** → status back to `draft` with a note; the author (or the AI in the studio) edits and resubmits.
- **Reject** → archived with a reason; never resolvable at runtime.

### Reviewer surface
A **Review inbox**: submitted artifacts (status, kind, author, submitted-at). Open one → the preview plus the change (a **structured diff** for data, a **code diff** for code artifacts) → **Approve / Request changes / Reject**; a required note on reject/changes; a signing confirmation on approve.

### Runtime trust rule
The engine resolves **only approved + signed** versions. Drafts and in-review artifacts render only in the authoring/preview harness, and code artifacts only in a **sandboxed** preview.

### Now (solo)
You are both author and reviewer, so keep it minimal: **data artifacts auto-publish** on valid; **code artifacts go through your normal Git review** (the studio/SDK emits a branch/PR; merging triggers the signed publish). A dedicated in-app Review inbox plus roles (contributor vs. reviewer/admin) is built only when external contributors arrive.

## 7. Component sketch (for implementation planning, not code)

- `server/authoring/service.ts` — `draftArtifact(kind, context, messages)` → runs the authoring AI step, validates, bounded-correction retries; returns `{ artifact, issues, revision }`.
- `server/authoring/schemas.ts` — the output schemas: `ModuleArtifact` (= `ModuleManifestData` + a bounded `implementation_ref` from the reusable-renderer whitelist + a config-schema **expressed as data**, e.g. a small JSON-Schema-ish field list rather than a Zod object) and `TemplateArtifact`.
- `server/authoring/transient-registry.ts` — builds `ValidationRegistries` = built-ins ⊕ draft, for validation and preview.
- `server/authoring/session.ts` — persisted authoring session (draft revisions + messages), likely an Inngest-free synchronous path with its own table.
- `app/(studio)/author/*` — the studio UI (chat + preview + structured view). Preview renders the engine composed with the draft via the transient registry.
- Publish → the cloud-registry Phase-1 pipeline (freeze bundle to R2, insert catalog row, invalidate caches).

### Note on config/property schemas as data
Today a module's `config_schema` and a component's property schema are **Zod objects (code)**. For AI authoring and cloud storage they must be expressed as **data** (JSON Schema). The codebase already serializes them with `z.toJSONSchema` (`registry-context.ts` `propertySchema`). V1 should treat the config/property schema as a **small declarative field list** (name, type, min, max, default, enum, required) that the engine compiles to a validator at load — so the AI authors data, not Zod code.

## 8. Reuse-vs-build summary

| Layer | V1 |
|---|---|
| AI provider + routing + caching | reuse |
| Draft → validate → correct loop | reuse (retargeted output schema) |
| Registry context for the model | reuse |
| Artifact validation (`checkManifest`) | reuse |
| Transient-registry validation seam | reuse (`ValidationRegistries`) |
| Live preview renderers | reuse |
| Authoring service + output schemas | build |
| Multi-turn session + persistence | build |
| Preview-from-transient-registry harness | build |
| Studio UI (chat + preview + structured view) | build |
| Review + sign + sandbox for code artifacts | deferred |

## 9. Open decisions
1. **Session persistence:** a dedicated `authoring_sessions`/`authoring_revisions` table vs. reuse of the generation tables. (Lean: a dedicated table — different lifecycle.)
2. **Reusable-renderer whitelist for V1:** which trusted primitive renderers a module may reference (e.g. "region", "arrow-flow", "emissive-pulse"). This list defines what the AI can produce without code review.
3. **Config/property schema format:** confirm the small declarative field-list shape (recommended) vs. storing JSON Schema directly.
4. **Where the studio lives:** a route in the main app vs. a separate admin surface.

## 10. Non-goals
- Shipping AI-generated **runtime code** to viewers without human review + signing.
- Replacing the trusted renderer architecture; the AI authors **what** to render (data), the trusted engine decides **how**.
- Physics-based fidelity.
