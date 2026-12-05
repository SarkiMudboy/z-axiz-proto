# CLAUDE.md

# AI-Powered Visual Learning Platform

## 1. Project Overview

This project is an AI-powered visual learning platform that helps students understand STEM concepts through interactive 2D and 3D visualizations.

Users should be able to:
- Upload an image or screenshot from a textbook containing a scientific illustration or diagram.
- Enter a STEM concept or topic using a text prompt.
- Have AI interpret the input, identify the underlying concept, components, and relationships.
- Match the identified concept to an existing visualization template.
- Add compatible, reusable modules for requested learning features the template does not provide itself.
- Generate a structured Visualization Specification that configures the selected template and modules.
- Explore the resulting interactive visualization through a web-based viewer.

The goal is not to build a generic image-to-video generator. It is to build a template-driven educational visualization engine where AI understands the educational content, then selects, configures and composes trusted, reusable templates and modules.

The initial audience is STEM students.

**The PRD.md file is the primary source of truth for product requirements and scope.** Always consult it before implementing features or making architectural decisions.

---

## 2. Core Product Principles

Follow these principles throughout development:

1. **Template-first generation:** AI should identify concepts, configure existing templates and compose them with registered modules, rather than generate arbitrary visualization code.
2. **Structured output:** AI must produce a structured Visualization Specification that conforms to a defined schema.
3. **Deterministic rendering:** Visualization behaviour and rendering should be controlled by trusted application code, not arbitrary AI-generated JavaScript.
4. **Renderer independence:** Educational concepts and visualization specifications should be independent of the underlying 2D or 3D rendering implementation.
5. **Scientific accuracy:** Prioritize scientifically accurate representations. Clearly communicate simplifications and limitations.
6. **Reusable templates and modules:** Different input images representing the same concept should be capable of using the same underlying template. A module should work with any template that exposes a compatible interface.
7. **Modular architecture:** Keep AI services, templates, modules, validation, visualization logic, and rendering independent.
8. **Prototype focus:** Prioritize proving the generative workflow and interactive visualization experience before introducing additional product features.
9. **Never invent capabilities:** If no template or registered module can provide a requested feature, report it as unsupported. Never fake it and never drop it silently.
10. **Honest fidelity:** Label output as illustrative or educational. Never present a simplified animation as a physics-based simulation.

---

## 3. Technology Stack

Use the following technologies unless the PRD is explicitly updated.

| Layer | Technology |
|---|---|
| Full-stack framework | Next.js (App Router) |
| Language | TypeScript |
| UI | React |
| Styling | Tailwind CSS |
| 3D rendering | Three.js |
| 2D rendering | SVG |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Background workflows | Inngest |
| File storage | Cloudflare R2, behind an S3-compatible storage abstraction |
| AI integration | Provider-agnostic TypeScript service layer |
| Validation | Zod (source of truth); JSON Schema generated from Zod |
| Package manager | Follow the existing repository configuration |

Do not introduce a separate Go backend.

Next.js is responsible for the frontend, application backend, API endpoints, authentication, uploads, and database access.

Inngest handles long-running background workflows. Worker functions should initially live in the same repository as the Next.js application.

The architecture should allow workers to be deployed independently in the future without requiring major changes to the application logic.

---

## 4. Architecture

Use a modular monolith architecture.

The application should have clearly separated modules for:

- Application UI
- API and application services
- Database access
- File storage
- AI integration
- Background workflows
- Template registry
- Module registry
- Capability planning and module composition
- Visualization specification generation
- Visualization validation
- 2D rendering
- 3D rendering
- Shared visualization behaviours

### 4.1 High-level generation workflow

The expected workflow is:

1. A user submits an image or text prompt.
2. Next.js validates the request and stores the input.
3. A generation record is created in PostgreSQL.
4. Next.js dispatches a generation event to Inngest.
5. The background workflow retrieves the input.
6. The image is preprocessed if necessary.
7. A multimodal AI model analyses the input.
8. The system identifies the STEM concept, components, relationships, and requested learning features.
9. The system selects a compatible visualization template.
10. The system determines the capabilities the request needs and compares them with the template's built-in capabilities.
11. The system selects compatible modules for missing capabilities, then resolves their dependencies and scene-object bindings in code.
12. AI generates a Visualization Specification for the composed template and modules, including request coverage.
13. The specification is validated against the schema, template and module rules, compatibility, dependencies, and bindings.
14. If validation fails, the workflow may perform a bounded correction/retry.
15. The validated specification is saved in PostgreSQL.
16. The generation status is updated to completed.
17. The frontend retrieves the result and renders the visualization.

Unsupported concepts should produce a clear, understandable error or unsupported-result state. Never fabricate a visualization simply to complete a generation request.

Requested features that nothing registered can provide are recorded as `unsupported` in the specification's request coverage and shown in the viewer. If an essential request is unsupported, the generation ends in the unsupported state (category `unsupported_capability`) rather than producing a visualization that ignores it. See PRD §21.7.

### 4.2 Important separation of responsibilities

**Next.js**
- Application pages and UI.
- API routes.
- Authentication and authorization.
- Request validation.
- Database operations.
- Upload handling and storage integration.
- Generation creation and status retrieval.
- Inngest event dispatching.

**Inngest workflows**
- Image preprocessing.
- AI analysis.
- Concept identification.
- Template matching.
- Capability planning and module selection.
- Module dependency resolution and binding (deterministic code, not AI).
- Specification generation.
- Specification validation.
- Bounded correction and retries.
- Result persistence.
- Generation status updates.

**Visualization engine**
- Specification parsing.
- Renderer selection.
- Object creation.
- Behaviour execution.
- Module execution through registered, trusted implementations.
- Animation control.
- Camera and interaction controls.
- Labels and educational explanations.

Do not place all business logic inside Next.js route handlers. Keep route handlers thin and delegate operations to application services.

---

## 5. Suggested Project Structure

Follow the existing repository structure if one already exists. Otherwise, use the following as a starting point:

```text
src/
├── app/
│   ├── (marketing)/
│   ├── (app)/
│   │   ├── dashboard/
│   │   ├── create/
│   │   └── visualizations/
│   ├── api/
│   │   ├── uploads/
│   │   ├── generations/
│   │   └── inngest/
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── ui/
│   ├── upload/
│   ├── generation/
│   └── viewer/
│
├── features/
│   ├── uploads/
│   ├── generations/
│   └── visualizations/
│
├── lib/
│   ├── db/
│   ├── storage/
│   ├── ai/
│   ├── inngest/
│   └── utils/
│
├── modules/
│   ├── templates/
│   ├── capabilities/           # capability vocabulary; interfaces (roles, signals)
│   ├── viz-modules/            # visualization modules: manifests, config schemas,
│   │                           # deterministic logic, registry; one folder per version
│   ├── visualization/
│   │   ├── specification/
│   │   ├── validation/
│   │   ├── behaviours/
│   │   └── engine/
│   └── generation/
│
├── renderers/
│   ├── 2d/
│   └── 3d/                     # each renderer keeps its module implementations
│                               # in a viz-modules/ folder, keyed by module ID and version
│
├── workers/
│   └── generate-visualization.ts
│
└── types/
    
drizzle/
schemas/
public/
```

This structure is a guideline, not a requirement to create every directory immediately. Avoid empty abstractions and unnecessary folders. Introduce modules as they become useful.

`src/modules/` holds code modules in general. Visualization modules (§7.2) live in `src/modules/viz-modules/`, so the two meanings of "module" don't collide. Templates and visualization modules must never import each other. They meet only through interfaces.

---

## 6. Visualization Specification

The Visualization Specification is one of the most important components of this project.

It acts as the contract between AI generation and the visualization engine.

It must be:
- Structured and machine-readable.
- Versioned.
- Independent of Three.js or SVG implementation details.
- Validated before rendering.
- Configurable through trusted templates and modules.
- Free of executable code, generated renderer code, and code paths or import locations.
- Capable of describing educational content and interactions.

At a minimum, the specification should support:

- Schema version.
- Visualization ID.
- Concept and subject metadata.
- Template identifier and exact version.
- Renderer type (`2d` or `3d`).
- Selected modules: exact ID and version, configuration, and bindings to scene objects.
- Scene configuration.
- Objects and components.
- Object relationships.
- Behaviours.
- Animations and animation stages.
- Interactions.
- Labels and annotations.
- Learning objectives.
- Educational explanations.
- Assets.
- Request coverage: for each requested feature, `provided`, `partial` or `unsupported`, what provides it, and a short reason.
- Fidelity level.
- Assumptions and limitations.

Example conceptual structure:

```json
{
  "schemaVersion": "1.0",
  "template": {
    "id": "two-stroke-engine",
    "version": "1.0"
  },
  "renderer": "3d",
  "metadata": {
    "title": "Two-Stroke Engine",
    "subject": "Physics",
    "concept": "Internal combustion engine"
  },
  "scene": {},
  "objects": [],
  "relationships": [],
  "modules": [
    {
      "id": "gas",
      "module": { "id": "gas-flow", "version": "1.0" },
      "config": {},
      "bindings": { "chamber": "cylinder", "exhaust_port": "exhaust-port" }
    }
  ],
  "behaviours": [],
  "animations": [],
  "interactions": [],
  "labels": [],
  "learningStages": [],
  "assets": [],
  "requestCoverage": [],
  "assumptions": [],
  "limitations": []
}
```

This is illustrative only. Define the actual schema deliberately and keep it consistent across the application.

### Specification rules

1. Define the schema before implementing AI specification generation.
2. Use Zod for application-level validation and derive TypeScript types where practical.
3. Use JSON Schema where interoperability or external validation is needed. Generate it from the Zod schema. Never hand-maintain it.
4. Include schema versioning from the beginning.
5. Validate all AI-generated output.
6. Never pass unvalidated specifications to the renderer.
7. Validate references to template objects, behaviours, animations, and assets.
8. Restrict AI output to supported template and module configuration fields.
9. Implement bounded retries for invalid specifications.
10. Preserve the original AI response and useful validation errors for debugging, subject to appropriate data-retention rules.
11. Validate that referenced template and module versions exist, that modules are compatible with the template and renderer, that dependencies are present with no cycles or conflicts, that every required binding role points to an existing object of an allowed type, and that each module's configuration matches its schema.
12. Validate request coverage: every `provided` entry must name a capability that the template or an included module actually provides.
13. Pin exact template and module versions. Never silently upgrade a stored specification.

---

## 7. Templates, Modules and Capabilities

PRD §21 defines this architecture in full.

- **Template:** the overall structure and domain of a visualization, such as a two-stroke engine, an electric field or a pendulum.
- **Module:** a reusable, independently versioned, trusted capability that attaches to any template exposing a compatible interface, such as gas flow or piston and crankshaft motion.
- **Capability:** a named learning feature from a fixed vocabulary defined in code, such as `flow.gas`. AI maps requests to capabilities; it cannot create new capability IDs.
- **Interface:** a versioned contract a template exposes to modules: object roles to bind, and signals modules may read, such as `crank_angle`.
- **Visualization Instance:** one template version plus selected module versions, their configuration and their bindings, described by a validated specification.

### 7.1 Templates

Templates are trusted, reusable definitions of how a particular STEM concept should be visualized.

A template should define:

- Unique ID and version.
- Subject and supported concepts.
- Supported renderers.
- Configuration schema.
- Available objects and components.
- Object relationships.
- Supported behaviours.
- Animation stages and events.
- Available interactions.
- Labels and educational content requirements.
- Required and optional assets.
- Default values and constraints.
- Core capabilities (always provided) and optional capabilities (provided, but configurable).
- The interfaces it exposes to modules.

A template should contain or reference deterministic behaviour implementations. It does not have to implement every capability its concept could show: a missing capability may come from a module, or be reported as unsupported.

AI should select and configure templates. It should not create arbitrary Three.js scenes or executable JavaScript.

Keep template definitions separate from generated visualization instances.

One template can power many different visualizations through different configurations and module combinations.

### 7.2 Modules

Every module version has a Zod-validated manifest declaring:

- ID, name, description and version.
- Capabilities it provides.
- Supported renderers.
- Configuration schema.
- Required interfaces, or an explicit list of compatible templates (prefer interfaces).
- Binding roles and allowed object types.
- Signals it reads and provides.
- Dependencies on other modules.
- Fidelity level: `illustrative`, `educational` or `physics_based`.
- Trusted implementation reference for each renderer.
- Assumptions, limitations and module-specific rules.

Module rules:

- The template and module registries are defined in application code. Never load a module from the database, a specification or AI output.
- A module interacts with a template only through interface roles and signals. It never reads template or other module internals, and contains no template-specific code.
- Dependency resolution, version selection and compatibility checks are deterministic code. AI only chooses among compatible candidates and proposes configuration and bindings.
- Templates, modules and interfaces are versioned independently, as `MAJOR.MINOR`. Published versions are immutable: any change creates a new version in its own folder. Keep every version that a stored specification references.
- No module in the prototype may declare `physics_based` fidelity.

### 7.3 Initial template candidates

The initial prototype should focus on a small number of polished examples:

1. Two-stroke engine — 3D.
2. Electric field around charges — 2D initially.
3. Simple pendulum — 2D.

Do not expand the template catalogue without first proving the end-to-end generation workflow. A four-stroke engine is the natural next template, because it would reuse the engine modules, but it is not part of the initial prototype.

### 7.4 Initial engine modules

Build the smallest set that delivers a polished two-stroke demo (PRD §9.4):

- **P0:** piston and crankshaft motion (`motion.piston_crank`, educational); gas flow (`flow.gas`, illustrative).
- **P1:** combustion (`process.combustion`, illustrative); valve operation (`mechanism.valve_timing`, educational).
- **P2, deferred:** fuel flow and injection; temperature visualization (illustrative only, with no numeric temperatures).

The electric-field and pendulum templates use built-in capabilities only. Until a second engine template exists, verify module reuse with a test-only template that implements the same interfaces.

### 7.5 Implement now versus defer

Implement in the prototype: template and module registries, capability and interface declarations, module manifests and config schemas, reusable trusted modules, AI capability planning and module selection, composition, dependency resolution, bindings, compatibility validation, independent versioning, and request coverage for unsupported features.

Defer: AI-generated module implementations, AI modifying templates, automatic publication of AI-created modules, autonomous capability development, AI-generated Three.js or SVG code, community modules or a marketplace, and physics-based simulation engines. Do not turn the prototype into a general-purpose, autonomous visualization development platform. PRD §22 describes the future direction only.

---

## 8. AI Integration

AI functionality must be isolated behind a provider-agnostic service layer.

Do not couple the application directly to a single provider's SDK throughout the codebase.

A suggested structure:

```text
lib/ai/
├── providers/
├── client.ts
├── types.ts
├── prompts/
│   ├── analyse-input.ts
│   ├── identify-concept.ts
│   ├── select-template.ts
│   ├── plan-capabilities.ts
│   └── generate-specification.ts
└── services/
    ├── analyse-input.ts
    ├── match-template.ts
    ├── plan-capabilities.ts
    └── generate-specification.ts
```

AI tasks should be separated into logical operations:

1. Input understanding.
2. Concept identification.
3. Component, relationship and requested-feature extraction.
4. Template matching.
5. Capability planning and module selection.
6. Template and module configuration, and binding proposals.
7. Visualization Specification generation, including request coverage.

AI chooses only from what code offers it: the registered capability vocabulary, the registered templates, and module candidates already filtered for compatibility. Generate prompt context about capabilities, templates and modules from the registries. Never write it separately by hand.

Use structured outputs whenever supported by the selected model/provider.

Do not assume AI responses are correct. Validate them against application schemas and domain-specific constraints.

Keep API keys and provider credentials on the server. Never expose them to the browser.

Do not allow AI-generated code to execute in the application. This includes module implementations: AI configures and composes registered modules, it never writes them.

---

## 9. Background Processing with Inngest

All potentially long-running generation work must execute asynchronously.

Next.js route handlers should not wait for an entire AI generation workflow to complete.

Expected behaviour:

1. The frontend submits a generation request.
2. The API creates a generation record.
3. The API dispatches an Inngest event.
4. The API immediately returns the generation ID and current status.
5. The frontend checks generation status.
6. The frontend loads the result when processing completes.

Suggested generation statuses:

- `queued`
- `processing`
- `completed`
- `failed`

Use Inngest's workflow capabilities for:
- Retries.
- Step-level execution.
- Failure handling.
- Timeouts.
- Concurrency control.

Keep generation status in PostgreSQL as the application's source of truth. Do not rely exclusively on the job provider's internal execution state.

### Reliability requirements

- Make workflow steps idempotent where possible.
- Avoid duplicate generation records.
- Use bounded retries.
- Distinguish transient provider errors from permanent validation, unsupported-concept or unsupported-capability errors.
- Record useful failure information.
- Ensure a failed job can be investigated and safely retried.
- Do not put image binaries or other large files in queue payloads. Pass storage keys or references instead.

---

## 10. API Design

Use versioned API endpoints.

Initial endpoint suggestions:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/uploads` | Request a signed upload URL for an image |
| POST | `/api/v1/generations` | Create a generation request |
| GET | `/api/v1/generations/[id]` | Retrieve generation status |
| GET | `/api/v1/generations/[id]/result` | Retrieve the completed result |
| GET | `/api/v1/visualizations/[id]` | Retrieve visualization metadata and specification |
| GET | `/api/v1/templates` | List supported templates, their capabilities and interfaces |
| GET | `/api/v1/modules` | Optional. List registered modules, versions and capabilities |
| GET | `/api/v1/health` | Health check |

`POST /api/v1/uploads` does not receive image bytes. It validates file metadata and returns an upload ID and a signed upload URL. The browser then uploads directly to object storage. See PRD §11.10 for the full endpoint list.

---

## 11. Resolved Technical Decisions

PRD §20 records the resolved technical decisions in full. Do not introduce alternative technologies without a clear technical reason and explicit approval.

- **ORM:** Drizzle ORM. Use migrations for every schema change, keep database access in a dedicated data-access layer, and use transactions for related writes.
- **Validation:** Zod is the source of truth. Infer TypeScript types from it and generate JSON Schema from it. Never maintain both by hand.
- **Hosting:** managed Node.js-compatible hosting for Next.js, and managed Inngest. Each AI step must fit the actual runtime's execution limit. Never assume that Inngest removes it.
- **Uploads:** the browser uploads directly to object storage with a signed URL.
  - The server generates object keys and tracks uploads in PostgreSQL.
  - Never trust client-supplied keys, extensions, content types, or ownership.
  - Verify the stored object's actual bytes before processing.
  - Maximum upload size is 10 MB (JPEG, PNG or WebP). Keep it in config, and keep the UI copy in sync with it. Maximum dimensions are still undecided.
- **Rate limiting:** PostgreSQL-backed, with atomic counters, behind a small interface.
- **Status updates:** HTTP polling of `GET /api/v1/generations/[id]`. SSE is deferred.
- **Object storage:** Cloudflare R2 with private buckets.
  - Upload signed URLs expire after 10 minutes, and download/view signed URLs after 15 minutes.
  - Never persist signed URLs.
