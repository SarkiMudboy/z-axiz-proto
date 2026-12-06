# Design: Cloud-hosted, user-generated templates and modules

- **Status:** Draft / proposal (not yet scheduled)
- **Last updated:** 2026-12-05
- **Related:** CLAUDE.md §7 (Templates, Modules, Capabilities), §8 (AI), §11 (Resolved decisions); PRD §21 (template/module/capability architecture), §22 (future direction — community modules / marketplace)

## 1. Goal and context

Today, templates and modules are **trusted registries defined in application code** (`src/modules/templates/registry.ts`, `src/modules/viz-modules/registry.ts`). Adding the `combustion` module and `gas-flow@1.1` meant editing the codebase.

The intended future (PRD §22) is that templates and modules are authored by **3D artists, engineers, and domain experts on the platform**, versioned and stored **outside the application code** — in the database and/or S3-compatible object storage (Cloudflare R2) — and loaded at runtime.

This document plans how to get there **safely**, because the move is not a simple "put the registry in a table." The governing constraint is unchanged from CLAUDE.md §2–3 and §7.2:

> Deterministic rendering by **trusted** code. Never load a module from the database, a specification, or AI output as **executable code**. No untrusted, user-supplied JavaScript may execute in a viewer.

## 2. The crux: a template/module is **data + trusted code**

Only the **data** part moves cleanly to the cloud. A module (templates are the same shape) consists of:

| Part | Example (`combustion@1.0`) | Nature | Cloud-portable? |
|---|---|---|---|
| Manifest (id, version, capabilities, interfaces, bindings, fidelity, assumptions) | `combustion/v1/manifest.ts` object | Declarative data (Zod-validated) | **Yes** |
| Config schema | `CombustionConfig` → `z.toJSONSchema` | Data (JSON Schema) | **Yes** |
| Deterministic logic | `sparkIntensity()` | Executable JS | No (needs curation or a safe format) |
| Validation rules | module `rules()` | Executable JS | No (same) |
| Renderer implementation | `createCombustion3D()` (Three.js) — **runs in every viewer** | Executable JS | No (security boundary) |

Templates split the same way: declarative structure (components, JSON-schema'd properties, interface refs, capability declarations) **plus** code (`rules()` and the per-renderer scene/drawing — `createEngineScene`, the SVG `DRAWINGS`).

**Conclusion:** the catalog can move to the cloud now; moving *behavior* to true user-generated content requires either **curation + signing** or a **safe declarative format** (see §5). Letting arbitrary users ship JS that executes in students' browsers is a critical XSS / arbitrary-code-execution boundary and is out of scope for any phase.

## 3. Two seams the codebase already has

These make the split tractable and should be preserved:

1. **Implementation indirection.** A manifest contains `implementation: { "3d": "gas-flow@1.1" }` — a *reference* to a trusted code entry resolved in a map (`src/renderers/3d/viz-modules/index.ts`, `MODULES_3D`). The manifest (data) never contains code. This reference is exactly where catalog (data) and implementation (code) separate.
2. **The glTF asset path.** `public/models/two-stroke-engine.v1.glb` is authored in Blender, stored as an asset, loaded (`model.ts`), and **driven by declarative signals** (crank angle → named nodes). This is the template for how 3D artists contribute: **assets + declarative bindings, not code.**

A third enabling seam already exists for validation: `validateSpecification(input, registries)` takes an injectable `ValidationRegistries`. Tests pass a fixture registry today; production can pass a **DB-backed** one with no change to the validator.

## 4. Recommended storage split

**Postgres = the catalog / registry** (the queryable index + lifecycle). Everything needed to *plan, validate, and compose* without fetching bytes:

- `capabilities`, `interfaces` (+ versions: roles, signals)
- `templates` (+ versions: component structure as JSON Schema, capability declarations, interface refs, fidelity)
- `modules` (+ versions: manifest JSON, config JSON Schema, provides/requires, bindings, dependencies, `implementation_ref`)
- authorship, publish/review status, compatibility, and which stored specs pin which versions.

Rationale: read-heavy relational data with referential integrity, transactional publish, and versioning — and both the AI planning context and the validator query it constantly.

**Object storage (R2) = immutable content bytes + large assets**, content-addressed (keyed by hash), never mutated:

- 3D assets (glTF/GLB, textures), images, thumbnails
- the frozen, serialized **version bundle** for each published version (manifest + schemas + any declarative behavior doc), so a published version is a single immutable object that can be pinned and kept forever
- delivered via short-lived signed URLs (per CLAUDE.md §11), CDN-cacheable.

**Rule of thumb:** query/join it → Postgres; fetch it whole and it's immutable/large → R2. The DB row references the R2 object key + content hash.

## 5. The executable-code problem — options

The central decision. Three trajectories:

1. **Curated + signed code (recommended first).** Experts submit implementations through a review pipeline; approved code is signed, bundled, and shipped with the app. The **catalog moves to DB/R2 now**; implementations stay first-party trusted code resolved via `implementation_ref`. "User-generated" in authorship and process, trusted at runtime. Lowest risk; unblocks most of the value (new templates/modules, 3D assets, configuration) immediately.
2. **Declarative, sandboxed behavior format (the endgame for open UGC).** Turn behavior into *data* the trusted engine interprets:
   - **Geometry / motion** → glTF asset + a declarative binding doc (named nodes ← signals), generalizing the existing model path. Covers most of what 3D artists and engine-builders want.
   - **Deterministic logic** → a constrained expression language / safe interpreter (no arbitrary JS; whitelisted functions; evaluated in a worker with time/step limits). Covers things like `sparkIntensity`.
   - **Drawing** → a whitelisted scene-graph vocabulary (primitives, arrows, regions, particles) the trusted renderer executes — not raw Three.js/SVG.
3. **Sandboxed arbitrary code (iframe / Worker / WASM + strict API, CSP, resource caps).** Most flexible, heaviest, largest attack surface. Not the primary path.

**Recommendation:** ship option 1's pipeline + the storage split; design option 2 as the path that eventually lets non-first-parties publish behavior; build the **3D-artist asset slice of option 2 first** (glTF + declarative bindings), since that path already works.

## 6. Versioning and lifecycle

- Lifecycle: `draft → in_review → published → deprecated`. Only **published** versions are immutable and pinnable (already enforced: "published versions are never edited", PRD §21.6).
- A published version = an **immutable, content-addressed R2 bundle** + an indexed DB row. Specs pin exact `id@version`; every referenced version is kept forever.
- Publish is a transaction: validate → freeze bundle to R2 → insert catalog row → invalidate caches.
- Independent `MAJOR.MINOR` versioning per template/module/interface, unchanged from PRD §21.6.

## 7. Runtime loading

- A **registry loader** replaces the static arrays. It merges the built-in first-party registry (kept, for dev/offline and as the reference implementation) with the published cloud catalog from Postgres; validates every manifest with the existing `checkManifest` logic **at publish and at load**; resolves assets from R2 via signed URLs; and caches aggressively (in-memory + the serialized AI planning context, invalidated on publish).
- The engine resolves `implementation_ref` → trusted code map (phase 1) **or** → declarative bundle (phase 2+).
- The validator reads the dynamic registry via the existing `ValidationRegistries` injection seam. Specs still pin exact versions.
- **Caching matters:** the registry is read-heavy and mostly immutable; the AI planning context (`registry-context.ts`) is generated from it and must stay stable/byte-identical for prompt-cache hits — cache the serialized context and invalidate only on publish.

## 8. Data model sketch

Version rows carry `manifest jsonb`, `config_schema jsonb`, `bundle_object_key`, `content_hash`, `status`, `fidelity`, `created_by`.

- `capabilities` — the fixed vocabulary (moderated; AI maps requests onto these, so changes are governed).
- `interfaces`, `interface_versions` — roles, signals.
- `templates`, `template_versions`.
- `modules`, `module_versions` (includes `implementation_ref`, `requires_interfaces`, `provides`, `dependencies`).
- `assets` — R2 key + content hash + kind (glTF, image).
- `authors`, `publications` / `reviews`.
- `pins` — which stored spec references which exact template/module version (for keep-forever + impact analysis).

## 9. Authoring experience (for creators)

- An SDK + local preview harness: render a draft against the **real** engine before submitting.
- Schema-driven validation with clear errors (the same Zod/JSON-Schema checks run server-side at publish).
- A submission / review portal (moderation, signing, publish).
- For 3D artists specifically: the Blender export conventions already documented in `model.ts` (one node per part, named anchors, gas-volume empties) + a binding editor.

## 10. Ingest / publish validation (trust at the boundary)

Validation happens **at publish**, not at generation, so a bad asset can never reach a student:

- Manifest: Zod + `checkManifest` (interfaces exist, bindings valid, renderer implementations present).
- Config/property schemas: valid JSON Schema, bounded.
- Compatibility: declared interfaces/versions resolve; dependencies resolve without cycles.
- Assets: valid glTF, size/complexity limits, node-name conventions satisfied.
- Fidelity: never `physics_based` in the prototype (PRD §21.8).
- Provenance: author identity, signature, review record.

## 11. Phased rollout

- **Phase 0 (now):** in-code registries. ✅ (includes `combustion@1.0`, `gas-flow@1.1`.)
- **Phase 1:** move the **catalog** to Postgres + **assets/bundles** to R2; dynamic registry loader; publish/version/review lifecycle; implementations stay first-party trusted code behind a review + sign pipeline. *This is the bulk of the request and is safe.*
- **Phase 2:** declarative asset + binding contributions — 3D artists ship glTF + bindings, no code.
- **Phase 3:** declarative logic/drawing DSL + sandbox → open behavior UGC.

## 12. Open decisions

1. **Trust model for v1:** curated/signed first-party implementations (option 1) vs. committing to the declarative-sandbox path immediately. Shapes everything downstream.
2. **Catalog source of truth:** DB-only vs. DB catalog + R2 immutable bundles (recommendation: both).
3. **Keep the built-in first-party registry** shipped and make the cloud registry additive (recommended) — for dev/offline and as the reference implementation.
4. Governance of the **capability vocabulary** (AI maps onto it): who can add capability IDs, and how that stays moderated.

## 13. Non-goals / explicitly out of scope

- Executing arbitrary user-supplied JavaScript in a viewer, in any phase.
- AI-generated module/template **implementations** (CLAUDE.md §7.5 defers this; AI configures and composes trusted modules, it never writes them).
- Physics-based fidelity.
