# Product Requirements Document (PRD)

## Interactive STEM Visualization Prototype

**Status:** Draft\
**Product:** Web-based AI visual learning prototype\
**Primary audience:** STEM students\
**Full-stack framework:** Next.js (App Router) + TypeScript, for
frontend and backend\
**API:** Next.js Route Handlers\
**Background processing:** Inngest\
**Database:** PostgreSQL (Drizzle ORM)\
**File storage:** Cloudflare R2 (S3-compatible), private, signed URLs\
**AI integration:** Provider-agnostic TypeScript service layer\
**Validation:** Zod (source of truth), with JSON Schema generated from
Zod\
**2D rendering:** SVG\
**3D rendering:** Three.js

------------------------------------------------------------------------

## 1. Product overview

### 1.1 What the website is about

The website is an AI-powered visual learning tool that turns textbook
illustrations, screenshots and written STEM topics into interactive 2D
or 3D visualizations.

A student can upload an image from a textbook, lecture slide or
worksheet, or enter a concept in text. The system interprets the input,
identifies the underlying concept, plans an appropriate visual
representation and produces a structured visualization that the browser
renders.

The result should be more than a static image or pre-rendered video.
Students should be able to manipulate it: rotate and zoom 3D models,
play and pause animations, select components, reveal labels and move
through explanatory stages.

### 1.2 Product proposition

> Upload a STEM illustration or enter a concept, then explore it as an
> interactive 2D or 3D learning experience.

### 1.3 Product principles

1.  Understand the input before rendering.
2.  AI generates a structured specification, not executable JavaScript
    or Three.js code.
3.  Reuse trusted templates and predefined behaviours wherever possible.
4.  Use supported primitives as a fallback for suitable simple concepts.
5.  Make outputs interactive, not merely animated.
6.  Prioritize scientific clarity and disclose simplifications.
7.  Keep the visualization specification independent of any one
    renderer.
8.  Build a small number of polished examples rather than broad,
    unreliable subject coverage.

------------------------------------------------------------------------

## 2. Target audience

### 2.1 Primary audience

STEM students, initially including secondary-school, college and
university students studying:

-   Physics
-   Introductory engineering and mechanics
-   Basic electricity and magnetism
-   Related foundational STEM topics

The initial user is a student who finds it difficult to understand a
process, structure or physical system from a static textbook
illustration.

### 2.2 Secondary users

Teachers, tutors and lecturers may use the website to demonstrate
concepts. Dedicated teacher workflows are not required for this
prototype.

### 2.3 User needs

Students need to:

-   Understand what a textbook diagram represents.
-   See how components relate to one another.
-   Observe processes and movement over time.
-   Rotate, zoom or otherwise inspect a model.
-   Select components and read explanations.
-   Explore a concept at their own pace.
-   Use their own learning material as the starting point.

------------------------------------------------------------------------

## 3. Product goals and success criteria

### 3.1 Primary goal

Demonstrate a reliable end-to-end workflow that converts an uploaded
STEM image or text prompt into a useful interactive 2D or 3D
visualization in a web browser.

### 3.2 Supporting goals

-   Demonstrate multimodal AI understanding of textbook-style
    illustrations.
-   Generate a structured, renderer-independent Visualization
    Specification.
-   Reuse predefined templates, components and animation behaviours.
-   Render visualizations through reusable 2D and 3D engines.
-   Provide useful controls and contextual explanations.
-   Establish an architecture that can later support a mobile
    application and additional subjects.

### 3.3 Prototype success criteria

The prototype is successful when:

1.  A user can submit an image or text prompt and receive a generation
    job.
2.  The system can identify supported concepts from representative
    inputs.
3.  The AI pipeline can produce a schema-valid Visualization
    Specification.
4.  The frontend can render supported specifications as interactive 2D
    or 3D outputs.
5.  Users can manipulate outputs using the controls defined for each
    visualization.
6.  Different source images depicting the same supported concept can map
    to the same reusable template.
7.  Unsupported or ambiguous requests fail gracefully rather than
    producing misleading visualizations.

### 3.4 Initial evaluation targets

These are proposed prototype targets, not established benchmarks.

  -----------------------------------------------------------------------
  Metric                                                   Initial target
  ------------------------------ ----------------------------------------
  Successful generation for                                          80%+
  supported test cases           

  Valid specification after                                          90%+
  validation/retry               

  Successful browser rendering                                       95%+
  of valid specifications        

  Time from submission to first                    Target under 2 minutes
  usable visualization           

  Reuse test                     5 different illustrations of one concept
                                          mapped to one suitable template
  -----------------------------------------------------------------------

Scientific correctness must also be reviewed for each initial template.

------------------------------------------------------------------------

## 4. Scope

### 4.1 In scope

-   Web application.
-   Image upload from a user's device.
-   Text-based concept input.
-   Optional context or instructions.
-   Image validation and normalization.
-   AI-based image and text understanding.
-   Concept identification and component extraction.
-   Visualization planning.
-   Template selection and configuration.
-   Primitive-based fallback for suitable simple concepts.
-   Structured Visualization Specification generation.
-   JSON Schema and domain validation.
-   Asynchronous generation jobs.
-   Interactive 2D rendering.
-   Interactive 3D rendering using Three.js.
-   Animation playback and stage navigation.
-   Component selection, labels and explanations.
-   Basic access to a generated result after page refresh, where
    practical.
-   Error and unsupported-input handling.

### 4.2 Out of scope

-   Community, public publishing, ratings, comments or social feeds.
-   User profiles, subscriptions and payment processing.
-   Native iOS or Android applications.
-   Live camera scanning or AR scanning.
-   AR, VR or holographic output.
-   A full learning management system.
-   Classroom administration, assignments or institutional dashboards.
-   Creator marketplace or public template editor.
-   Arbitrary execution of AI-generated JavaScript or other code.
-   General-purpose, high-fidelity physics simulation.
-   Guaranteed support for every STEM subject or uploaded diagram.
-   Automated production-quality 3D asset generation for arbitrary
    objects.

------------------------------------------------------------------------

## 5. Supported input types

### 5.1 Image input

Users can upload a textbook illustration, diagram, chart, schematic or
screenshot.

Initial formats:

-   JPEG / JPG
-   PNG
-   WebP

The maximum file size is 10 MB (10 × 1024 × 1024 bytes), shown to users
as "up to 10 MB" (§20.4).

The system must validate actual file content, not only the extension.
The backend should enforce configurable file-size and dimension limits,
correct EXIF orientation, normalize images for processing and preserve
the original upload.

Do not automatically crop away labels, arrows or contextual information.
The initial interface should support file browsing and drag-and-drop.
Clipboard paste is optional.

### 5.2 Text input

Users can enter a STEM concept or question without uploading an image.

Examples:

-   "Explain electromagnetic induction."
-   "Show how a simple pendulum moves."
-   "Create an interactive model of a pulley system."

### 5.3 Optional context and instructions

Users can add a short instruction, for example:

-   "Focus on how the piston moves."
-   "Show the relationship between the two pulleys."
-   "Explain the direction of the magnetic field."
-   "Create a 2D version of this diagram."

This field is optional.

### 5.4 Renderer preference

Users can choose:

-   **Automatic:** The system recommends 2D or 3D.
-   **2D:** Prefer a 2D visualization.
-   **3D:** Prefer a 3D visualization.

If a requested renderer is unsuitable, the system should explain the
limitation rather than misrepresent the output.

------------------------------------------------------------------------

## 6. Required website pages and sections

The prototype has three primary application views.

### 6.1 Landing / input page

**Purpose:** Allow users to submit an image or text topic.

Required sections:

1.  **Header:** Product name or logo placeholder and simple navigation.
    Account and community navigation are not required.
2.  **Introduction:** Explain that users can turn STEM diagrams and
    concepts into interactive visualizations.
3.  **Input mode:** Image upload and text prompt.
4.  **Upload area:** Drag-and-drop, browse files, image preview,
    remove/replace control and accepted-format guidance.
5.  **Optional context:** A short instruction field.
6.  **Renderer preference:** Automatic, 2D or 3D.
7.  **Generate action:** Validate input and prevent duplicate
    submissions.
8.  **Example prompts:** A small set of supported concepts, with a clear
    indication that coverage is limited.

### 6.2 Generation status page or panel

**Purpose:** Explain what the system is doing during processing.

Required content:

-   Current processing stage and human-readable status.
-   Progress indicator or stage tracker.
-   Failure message and retry action, where appropriate.
-   A way to return to the input page.

Suggested stages:

1.  Upload received.
2.  Understanding the input.
3.  Planning the visualization.
4.  Generating the specification.
5.  Validating the result.
6.  Preparing the visualization.

Do not show completion until the backend confirms that the result is
available.

### 6.3 Visualization viewer page

**Purpose:** Present the generated interactive learning experience.

Required sections:

1.  **Header:** Visualization title, identified concept, renderer
    indicator and back action.
2.  **Main visualization canvas:** Large viewing area with loading and
    rendering-error states.
3.  **Playback controls:** Play, pause, reset, speed control where
    supported and stage navigation where supported.
4.  **3D camera controls:** Orbit/rotate, zoom, pan and reset view.
5.  **Component interaction:** Select an object, highlight it and show
    its name and explanation.
6.  **Labels:** Show/hide labels and display relevant component names.
7.  **Learning panel:** Stage title, short explanation, previous/next
    controls and current-stage indicator.
8.  **Limitations notice:** Disclose assumptions and indicate when the
    output is illustrative rather than a full physical simulation.

### 6.4 Optional recent-results view

A simple recent-results list may be added if useful for demonstrations.
It is not required for the core workflow. A full account-based library
is out of scope.

------------------------------------------------------------------------

## 7. Functional requirements

Priority labels: **P0** = required for core prototype; **P1** =
important but may be simplified; **P2** = optional enhancement.

### 7.1 Input and upload

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  IN-01                   User can upload an      P0
                          image from their        
                          device.                 

  IN-02                   User can enter a        P0
                          concept as text.        

  IN-03                   User can provide        P0
                          optional                
                          context/instructions.   

  IN-04                   User can select         P0
                          automatic, 2D or 3D     
                          rendering preference.   

  IN-05                   Interface previews an   P1
                          uploaded image.         

  IN-06                   User can remove or      P1
                          replace a selected      
                          image.                  

  IN-07                   System validates file   P0
                          type, size and          
                          dimensions.             

  IN-08                   System shows useful     P0
                          errors for unsupported  
                          files.                  

  IN-09                   Image preparation       P0
                          preserves relevant      
                          labels and context.     
  -----------------------------------------------------------------------

### 7.2 AI input understanding

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  AI-01                   Analyze uploaded images P0
                          using a multimodal AI   
                          model.                  

  AI-02                   Interpret text-only     P0
                          prompts.                

  AI-03                   Identify likely concept P0
                          and subject area.       

  AI-04                   Identify visible        P0
                          components and their    
                          relationships where     
                          possible.               

  AI-05                   Identify diagram type,  P1
                          such as schematic,      
                          technical illustration  
                          or graph.               

  AI-06                   Extract relevant labels P1
                          and surrounding context 
                          where available.        

  AI-07                   Identify likely         P1
                          learning objectives.    

  AI-08                   Indicate uncertainty or P1
                          ambiguity.              

  AI-09                   Never present uncertain P0
                          model interpretation as 
                          verified scientific     
                          fact.                   
  -----------------------------------------------------------------------

### 7.3 Visualization planning and generation

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  VG-01                   Determine an            P0
                          appropriate             
                          visualization approach. 

  VG-02                   Select a supported 2D   P0
                          or 3D renderer.         

  VG-03                   Check for a suitable    P0
                          predefined template.    

  VG-04                   Configure a matching    P0
                          template when           
                          available.              

  VG-05                   Use supported           P1
                          primitives for suitable 
                          simple concepts without 
                          a dedicated template.   

  VG-06                   Generate a structured   P0
                          Visualization           
                          Specification.          

  VG-07                   Include scene objects,  P0
                          properties and          
                          relationships.          

  VG-08                   Include supported       P0
                          animation and           
                          interaction             
                          definitions.            

  VG-09                   Include labels and      P1
                          explanatory content     
                          where relevant.         

  VG-10                   Include a schema        P0
                          version.                

  VG-11                   Never execute arbitrary P0
                          AI-generated JavaScript 
                          or Three.js code.       

  VG-12                   Gracefully reject       P0
                          unsupported or unsafe   
                          specifications.         
  -----------------------------------------------------------------------

### 7.4 Template and component system

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  TP-01                   Provide a registry of   P0
                          available templates.    

  TP-02                   Each template has an    P0
                          identifier and version. 

  TP-03                   Each template declares  P0
                          supported concepts and  
                          renderers.              

  TP-04                   Each template declares  P0
                          supported components,   
                          behaviours and          
                          configuration.          

  TP-05                   Template configuration  P0
                          is validated against a  
                          schema.                 

  TP-06                   Support reusable        P1
                          primitive components.   

  TP-07                   Support references to   P1
                          GLB/glTF assets.        

  TP-08                   Different images of the P0
                          same supported concept  
                          can configure the same  
                          template.               
  -----------------------------------------------------------------------

### 7.5 Validation

  -------------------------------------------------------------------------
  ID                      Requirement               Priority
  ----------------------- ------------------------- -----------------------
  VA-01                   Validate generated JSON   P0
                          against the specification 
                          schema.                   

  VA-02                   Validate required fields  P0
                          and unique object IDs.    

  VA-03                   Validate references to    P0
                          supported components and  
                          behaviours.               

  VA-04                   Validate geometry         P0
                          parameters against        
                          allowed ranges.           

  VA-05                   Apply concept-specific    P1
                          rules for initial         
                          templates.                

  VA-06                   Allow a bounded           P1
                          correction/regeneration   
                          attempt when validation   
                          fails.                    

  VA-07                   Return a useful error if  P0
                          validation cannot         
                          succeed.                  
  -------------------------------------------------------------------------

### 7.6 Rendering and interaction

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  RE-01                   Render supported 2D     P0
                          specifications using    
                          SVG.                    

  RE-02                   Render supported 3D     P0
                          specifications using    
                          Three.js.               

  RE-03                   3D renderer supports    P0
                          orbit, zoom and pan.    

  RE-04                   Support play, pause and P0
                          reset where animation   
                          is defined.             

  RE-05                   User can select         P0
                          supported               
                          objects/components.     

  RE-06                   Selected component is   P0
                          highlighted.            

  RE-07                   Display selected        P0
                          component name and      
                          explanation where       
                          supplied.               

  RE-08                   Support showing/hiding  P1
                          labels.                 

  RE-09                   Support animation speed P1
                          adjustment.             

  RE-10                   Support navigation      P1
                          between learning        
                          stages.                 

  RE-11                   Display a useful error  P0
                          if a specification or   
                          asset cannot render.    

  RE-12                   Execute only            P0
                          predefined, trusted     
                          behaviours.             
  -----------------------------------------------------------------------

### 7.7 Generation jobs and status

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  JOB-01                  Create a generation job P0
                          for each submitted      
                          request.                

  JOB-02                  Run long-running        P0
                          generation              
                          asynchronously.         

  JOB-03                  Persist job status.     P0

  JOB-04                  Allow frontend          P0
                          retrieval of job        
                          status.                 

  JOB-05                  Provide status updates  P0
                          through HTTP polling    
                          (§20.6).                

  JOB-06                  Record useful failure   P0
                          details for debugging.  

  JOB-07                  Support controlled      P1
                          retries where           
                          appropriate.            

  JOB-08                  Allow a submitted job   P1
                          to be recovered after a 
                          page refresh.           
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 8. Important user journeys

### Journey 1: Upload a textbook illustration and generate a 3D visualization

1.  Student opens the website.
2.  Student selects image upload and chooses a textbook illustration.
3.  Website displays an image preview.
4.  Student optionally enters "Explain how this engine works."
5.  Student selects Automatic rendering.
6.  Student clicks Generate.
7.  Website displays generation status.
8.  Backend stores the image and creates an asynchronous job.
9.  AI identifies the concept, components and relationships.
10. Planner selects and configures a suitable template.
11. Backend validates the generated specification.
12. Frontend receives the completed result.
13. Three.js renders the interactive model.
14. Student rotates and zooms the model, plays the animation and selects
    components to read explanations.

**Acceptance criteria:** A supported image is accepted; job progress is
visible; a valid specification is produced; the viewer renders it; and
the user can operate the controls defined for the visualization.

### Journey 2: Enter a concept without an image

1.  Student enters a topic, such as "Explain electromagnetic induction."
2.  Student optionally adds instructions.
3.  Student selects 2D, 3D or Automatic.
4.  Student clicks Generate.
5.  System interprets the text prompt and plans a supported
    visualization.
6.  Backend validates the specification.
7.  Frontend renders the result.
8.  Student explores the visualization.

**Acceptance criteria:** An image is not required; the same generation
pipeline is used after input normalization; unsupported concepts receive
a clear message.

### Journey 3: Explore a 3D visualization

1.  Student opens a completed 3D visualization.
2.  Student rotates, zooms and pans the model.
3.  Student plays, pauses or resets the animation.
4.  Student selects a component.
5.  Component is highlighted and its explanation appears.
6.  Student navigates through learning stages.

**Acceptance criteria:** Camera controls work independently of
animation; selection identifies the correct component; playback and
reset behave consistently; stage navigation updates the explanation and
relevant scene state.

### Journey 4: Explore a 2D visualization

1.  Student submits an image or text prompt.
2.  Student selects 2D or accepts the system's recommendation.
3.  System generates and validates a 2D specification.
4.  SVG renderer displays the scene.
5.  Student plays the animation, selects an object and reads its
    explanation.
6.  Student navigates learning stages.

**Acceptance criteria:** Supported primitives render; interactive
objects can be selected; animation controls work for supported scenes.

### Journey 5: Unsupported or ambiguous input

1.  Student submits an image or text prompt.
2.  AI cannot confidently identify a supported concept, or no suitable
    generation route exists.
3.  System does not fabricate a visualization.
4.  Website explains the limitation or asks for clarification.
5.  Student can return to the input page and try again.

**Acceptance criteria:** The user receives a useful explanation; invalid
specifications never reach the renderer; the job records an appropriate
status and diagnostic information.

------------------------------------------------------------------------

## 9. Initial supported concepts and demo scenarios

Prioritize a small number of polished examples.

  -----------------------------------------------------------------------
  Concept                 Preferred output        Demonstrates
  ----------------------- ----------------------- -----------------------
  Two-stroke engine       3D                      Complex mechanical
                                                  template, component
                                                  relationships and
                                                  synchronized animation

  Electric field around   2D initially; 3D as an  Field visualization and
  charges                 extension               configurable scientific
                                                  objects

  Simple pendulum         2D                      Motion, adjustable
                                                  parameters and
                                                  animation controls
  -----------------------------------------------------------------------

A basic electric circuit or pulley system may be a fourth example if
capacity permits.

### 9.1 Two-stroke engine

The initial visualization should include, as appropriate to the selected
model:

-   Cylinder, piston, connecting rod and crankshaft.
-   Intake and exhaust ports.
-   Relevant gas-flow or combustion representation.
-   Labels for major components.
-   Animation stages for the operating cycle.
-   Synchronized piston and crankshaft movement.
-   Play, pause and reset.
-   3D orbit, zoom and pan.
-   Component selection and explanation.

Kinematic relationships and operating-cycle explanations must be
reviewed. A visually convincing but mechanically incorrect animation is
not acceptable as a learning output.

### 9.2 Electric field

The initial field visualization should include:

-   One or more charge objects.
-   Charge polarity and value where supported.
-   Field-line or vector representation.
-   Direction indicators.
-   Labels and explanatory text.
-   Configurable supported charge arrangements.
-   An interactive 2D view.
-   Optional 3D representation if supported.

Calculations and visual conventions must be consistent with the
educational simplifications used.

### 9.3 Simple pendulum

The initial pendulum visualization should include:

-   Pivot, pendulum arm and bob.
-   Equilibrium position.
-   Angular displacement or amplitude indicator.
-   Animated oscillation.
-   Play, pause and reset.
-   Adjustable length and amplitude, if implemented.
-   Labels and a short explanation.

State whether the model is an idealized simple pendulum and identify its
assumptions.

------------------------------------------------------------------------

## 10. Visualization Specification requirements

The Visualization Specification is the contract between the AI pipeline
and the rendering engine. It must be versioned and renderer-independent.

### 10.1 Required top-level sections

The initial schema should support:

-   `schema_version`
-   `id`
-   `title`
-   `concept_id`
-   `renderer`
-   `metadata`
-   `scene`
-   `objects`
-   `relationships`
-   `behaviors`
-   `animations`
-   `interactions`
-   `labels`
-   `learning_stages`
-   `assets`
-   `assumptions`
-   `limitations`

The exact schema may evolve, but it must remain explicit and versioned.

### 10.2 Scene and object data

Each object should have:

-   Unique ID.
-   Supported type.
-   Geometry or asset reference.
-   Position and orientation where applicable.
-   Material or visual style.
-   Optional label.
-   Optional interaction configuration.
-   Optional behaviour bindings.

### 10.3 Behaviour definitions

Behaviours must refer to a predefined registry of trusted
implementations. Initial types may include:

-   Rotation.
-   Translation.
-   Harmonic motion.
-   Particle flow.
-   Vector-field display.
-   Visibility toggle.
-   Highlighting.

### 10.4 Animation definitions

Animations should support:

-   Start and end states or parameters.
-   Duration or playback configuration.
-   Stage association.
-   Target object or behaviour.
-   Playback and reset semantics.

### 10.5 Compatibility

The frontend must reject unsupported schema versions or feature types
gracefully. The specification should support future renderer
implementations without redesigning the generation pipeline.

------------------------------------------------------------------------

## 11. Technical architecture and implementation requirements

### 11.1 Technology stack

| Layer | Technology |
|---|---|
| Full-stack framework | Next.js (App Router) with TypeScript, for both frontend and backend |
| API | Next.js Route Handlers |
| Background processing | Inngest, for asynchronous AI generation workflows, retries and job orchestration |
| Database | PostgreSQL, accessed through Drizzle ORM (§20.1) |
| 3D rendering | Three.js |
| 2D rendering | SVG |
| File storage | Cloudflare R2 through an S3-compatible storage abstraction (§20.7) |
| AI integration | Provider-agnostic TypeScript service layer |
| Validation | Zod as the source of truth; JSON Schema generated from Zod (§20.2) |
| Styling | Tailwind CSS or an equivalent styling system |

In this document, **"backend"** means the server side of the Next.js
application (Route Handlers and server-only modules) together with the
Inngest functions. There is no separate Go backend, API service or
microservice for this prototype.

### 11.2 System architecture

The prototype is a **single TypeScript repository** organised as a
modular monolith with two runtime roles:

1.  **Next.js application.** It handles:
    -   the application UI
    -   authentication where required (the prototype itself has no user
        accounts; see §4 and §17)
    -   API endpoints
    -   uploads
    -   database access
    -   accepting generation requests

2.  **Inngest functions.** These handle the long-running background
    workflow:
    -   image processing
    -   AI analysis
    -   template matching
    -   Visualization Specification generation
    -   validation
    -   persistence

Architecture requirements:

-   Worker functions and shared business logic live in the same
    repository as the Next.js application. No separate Go backend or
    microservice is used for the prototype.
-   A generation request returns immediately with a generation (job) ID.
    The frontend retrieves progress and results asynchronously.
-   Job state and Visualization Specifications are stored in PostgreSQL.
    Uploaded images and 3D assets are stored in object storage.
-   The visualization engine, templates, AI integration and rendering
    layers are modular and independent of each other.
-   Business logic must not depend on Next.js or on Inngest. This lets
    the background workers be deployed independently later, without
    rewriting them (see §11.11).

Request flow:

``` text
Browser ──► Next.js Route Handler ──► PostgreSQL (create generation, status=queued)
   ▲              │                └─► Object storage (uploaded image)
   │              └─► Inngest event "generation/requested" { generationId }
   │                                   │
   │                         Inngest function (durable steps)
   │                         understand → plan → match template →
   │                         generate spec → validate → persist
   │                                   │
   │                         PostgreSQL (status, stage, spec)
   └── poll GET /api/v1/generations/{id} ◄───────────┘
```

### 11.3 Frontend

Required technologies:

-   Next.js App Router with React and TypeScript.
-   SVG for the initial 2D renderer.
-   Three.js for the 3D renderer.
-   Tailwind CSS or an equivalent styling system.

Separate application UI from the visualization engine. The Three.js
scene must not own the entire application interface.

Requirements:

-   The viewer and renderers are **client components**. Three.js must
    not run during server rendering, so load the 3D renderer on the
    client only.
-   Pages may use Server Components for static content and initial data.
    Generation status and results must be fetched from the API
    asynchronously.
-   Client code calls only the Route Handlers. It must never import
    server-only modules (database, storage, AI or Inngest).

### 11.4 Server: Next.js Route Handlers

-   The API is implemented as Next.js Route Handlers under
    `src/app/api/v1/`.
-   Route Handlers are thin. They do the following and contain no
    generation logic:
    -   validate input with Zod
    -   call server-only services (repositories, storage)
    -   send Inngest events
    -   return JSON
-   Database access goes through a repository layer built on Drizzle ORM
    (§20.1).
-   Server-only modules are marked as such, so they cannot be bundled
    into client code.
-   Configuration and secrets come from environment variables that are
    validated with Zod at start-up.

### 11.5 Repository structure

Suggested structure (single repository):

``` text
src/
  app/                          # Next.js App Router
    (pages)/                    # landing/input, status, viewer routes
    api/
      v1/
        uploads/route.ts
        generations/route.ts
        generations/[id]/route.ts
        generations/[id]/result/route.ts
        visualizations/[id]/route.ts
        templates/route.ts
        health/route.ts
      inngest/route.ts          # Inngest serve endpoint (internal)
  components/
    upload/
    generation/
    viewer/
    controls/
  features/
    input/
    generation/
    visualization/
  renderers/                    # client-only
    2d/                         # SVG renderer
    3d/                         # Three.js renderer
  visualization-engine/         # isomorphic: no React, Next.js or Three.js imports
    schema.ts                   # Zod schema for the Visualization Specification
    types.ts
    parser.ts
    validator.ts
    behavior-registry.ts
  server/                       # server-only; framework-independent business logic
    config/
    db/
      schema.ts
      client.ts
    repositories/
    storage/                    # S3-compatible object storage adapter
    processing/                 # image validation and processing
    ai/
      provider.ts               # provider-agnostic interface
      providers/                # concrete provider adapters
      prompts/
    templates/                  # template registry and matching
    generation/                 # pipeline steps: understand, plan, generate, validate, persist
  inngest/
    client.ts
    functions/
      generate-visualization.ts # orchestrates server/generation steps
  lib/
    api-client.ts               # typed client for the Route Handlers

migrations/                     # generated by Drizzle Kit
schemas/
  visualization-spec.v1.json    # JSON Schema generated from the Zod schema; do not edit
```

Dependency rules:

-   `visualization-engine/` depends on nothing application-specific. The
    renderers (browser) and the validation step (server) both use it.
-   `renderers/` depends on `visualization-engine/` only.
-   `server/` must not import `next/*` or `inngest`.
-   `inngest/functions/` and `app/api/` are thin adapters over
    `server/`.

### 11.6 AI integration

Access the AI provider through a **provider-agnostic TypeScript service
layer** (`server/ai/provider.ts`). This lets models and providers change
without rewriting the pipeline. Provider SDKs are imported only inside
`server/ai/providers/`.

Separate the AI pipeline into:

1.  Input understanding.
2.  Visualization planning.
3.  Specification generation.
4.  Optional correction/review.

Use structured output where supported, driven by the specification's
JSON Schema. All output must still be validated by the backend (§11.8)
before it is persisted or returned.

### 11.7 Background processing (Inngest)

Generation must be asynchronous:

1.  The Route Handler receives the request and validates it with Zod.
2.  If there is an image, it is validated and stored in object storage.
3.  A generation record is created in PostgreSQL with status `queued`.
4.  A `generation/requested` event is sent to Inngest with the
    generation ID.
5.  The Route Handler responds immediately (`202 Accepted`) with the
    generation ID.
6.  The Inngest function runs the pipeline as durable steps:
    1.  image processing
    2.  input understanding
    3.  visualization planning
    4.  template matching
    5.  specification generation
    6.  validation, with a bounded correction attempt
    7.  persistence
7.  Each step updates the persisted status and stage in PostgreSQL.
8.  The frontend retrieves progress and the result from the API.

Requirements:

-   PostgreSQL is the source of truth for job state. The frontend never
    queries Inngest directly.
-   Each step is idempotent and keyed by the generation ID, so retries do
    not duplicate records or assets.
-   Retries are bounded per step. When retries run out, a failure handler
    marks the generation `failed` with a failure category (JOB-06,
    §12.2).
-   Concurrency limits protect the AI provider and storage from bursts.
-   Status updates use HTTP polling (§20.6). SSE is deferred.

### 11.8 Validation

-   **Zod** validates at runtime at every boundary:
    -   API request bodies and parameters
    -   environment configuration
    -   AI output
    -   the Visualization Specification before persistence
-   **JSON Schema** is the published, versioned contract for the
    Visualization Specification (`schemas/visualization-spec.v1.json`).
    It is used for AI structured output and for compatibility checks.
-   The Zod schema is the single source of truth. The JSON Schema is
    generated from it, so the two cannot drift (§20.2).
-   Semantic checks that a schema cannot express run after schema
    validation:
    -   unique object IDs
    -   references to supported components and behaviours
    -   geometry ranges
    -   concept-specific rules

    These cover VA-01 to VA-07.

### 11.9 Data storage

Use PostgreSQL, accessed through Drizzle ORM, for:

-   Generation jobs (status, stage, timings, failure details).
-   Input metadata.
-   Concept analysis.
-   Visualization metadata.
-   Visualization specifications (JSONB).
-   Template metadata.
-   Upload records (issued object key, status, verification results).
-   Rate-limit counters (§20.5).

Use Cloudflare R2, through the S3-compatible storage abstraction, for:

-   Uploaded images.
-   GLB/glTF models.
-   Textures.
-   Other visualization assets.

Object storage is private. The browser uploads through 10-minute signed
upload URLs and receives assets through 15-minute signed download URLs,
never through public bucket access (§12.3, §15, §20.4, §20.7).

Individual scene objects do not need separate relational tables for this
prototype.

### 11.10 API endpoints

The endpoints are implemented as Next.js Route Handlers:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/uploads` | Validate file metadata and return an upload ID and a signed upload URL. The browser then uploads the image directly to object storage (§20.4). |
| POST | `/api/v1/generations` | Submit image or text generation request; returns `202` with the generation ID immediately |
| GET | `/api/v1/generations/{id}` | Retrieve generation status and current stage |
| GET | `/api/v1/generations/{id}/result` | Retrieve completed result |
| GET | `/api/v1/visualizations/{id}` | Retrieve visualization metadata and specification |
| GET | `/api/v1/templates` | List supported templates |
| GET | `/api/v1/health` | Health check |
| GET/POST/PUT | `/api/inngest` | Inngest serve endpoint. Internal: called only by Inngest and verified with the Inngest signing key. Not part of the public API. |

Example image-based request:

``` json
{
  "input_type": "image",
  "image_id": "uploaded-image-id",
  "context": "Explain how this engine works.",
  "preferred_renderer": "auto"
}
```

Example text-based request:

``` json
{
  "input_type": "text",
  "text": "Explain electromagnetic induction.",
  "preferred_renderer": "2d"
}
```

Example response to `POST /api/v1/generations`:

``` json
{
  "generation_id": "gen_01H...",
  "status": "queued"
}
```

The API should return clear validation errors (derived from Zod issues)
for malformed requests and unsupported inputs.

### 11.11 Deployment

-   **Application:** one Next.js deployment hosts the following:
    -   the UI
    -   the Route Handlers
    -   the Inngest serve endpoint
-   **Hosting:** managed Node.js-compatible hosting (§20.3).
-   **Orchestration:** managed Inngest receives events
    and invokes the functions through the serve endpoint. Each step runs
    as its own invocation, so each step must finish within the hosting
    platform's request duration limit.
-   **Database:** managed PostgreSQL. ORM migrations run as part of the
    deployment pipeline, before the new application version takes
    traffic.
-   **Object storage:** Cloudflare R2, accessed through the
    S3-compatible storage abstraction and configured by endpoint, bucket
    and credentials (§20.7).
-   **Local development:**
    -   the Next.js dev server
    -   the Inngest Dev Server
    -   PostgreSQL
    -   an S3-compatible local store (for example MinIO), for example via
        Docker Compose
-   **Secrets:** environment variables, server-side only, validated at
    start-up:
    -   AI provider keys
    -   database URL
    -   storage credentials
    -   Inngest event and signing keys
-   **Independent workers (later, not required for the prototype):**
    1.  Serve the same `inngest/functions/` from a standalone Node.js
        service.
    2.  Point Inngest at that service.

    The Next.js app then only sends events. Because the business logic
    in `server/` is framework-independent, no pipeline code changes.

------------------------------------------------------------------------

## 12. Non-functional requirements

### 12.1 Performance

-   The website remains responsive while generation runs.
-   Long-running AI operations do not block API requests.
-   The 3D renderer avoids unnecessary scene reconstruction.
-   Reusable assets are cached where appropriate.
-   Large images and 3D assets are optimized for browser delivery.
-   Generation latency is measured during testing.

### 12.2 Reliability

-   Generation job status is persisted.
-   Background (Inngest) function failures must not leave jobs
    permanently marked as processing. A failure handler marks
    exhausted jobs as failed.
-   Retries are bounded.
-   Invalid specifications never reach the renderer.
-   Frontend rendering failures produce recoverable error states.

### 12.3 Security

-   Validate uploaded files by content and enforce size limits.
-   Never execute arbitrary AI-generated code.
-   Restrict asset access appropriately.
-   Keep AI provider credentials on the backend, in server-only
    modules. They must never be included in client bundles or in
    `NEXT_PUBLIC_*` variables.
-   Verify requests to the Inngest serve endpoint with the Inngest
    signing key.
-   Apply request rate limits appropriate to the demo, tracked in
    PostgreSQL (§20.5).
-   Do not expose internal errors, secrets or storage credentials to the
    browser.
-   Define file handling and retention policies.

### 12.4 Usability and accessibility

-   Responsive on common desktop and tablet sizes.
-   Clearly communicate upload and generation states.
-   Controls have readable labels and accessible names.
-   Important information is not conveyed through colour alone.
-   Explanations use clear, student-friendly language.
-   Provide a text explanation where possible so users are not wholly
    dependent on manipulating the scene.

### 12.5 Browser support

Target current desktop versions of Chrome, Edge, Firefox and Safari,
subject to Three.js compatibility testing.

### 12.6 Observability

Record:

-   Generation job ID.
-   Processing stage and duration.
-   AI provider/model identifier.
-   Validation outcome.
-   Specification/schema version.
-   Failure category and diagnostic details.

Do not log API secrets or unnecessary sensitive user content.

------------------------------------------------------------------------

## 13. Error handling and edge cases

  -----------------------------------------------------------------------
  Scenario                            Expected behaviour
  ----------------------------------- -----------------------------------
  Unsupported image format            Reject upload and explain accepted
                                      formats

  Image exceeds size limit            Reject and show limit

  Corrupt image                       Show clear processing error

  No image and no text                Prevent submission

  Ambiguous concept                   Ask for clarification or explain
                                      uncertainty

  Unsupported concept                 Explain current prototype
                                      limitations

  AI provider failure                 Mark job failed and offer
                                      controlled retry

  Invalid AI JSON                     Attempt bounded correction, then
                                      fail safely

  Unsupported renderer feature        Reject or offer a supported
                                      alternative

  Missing 3D asset                    Show rendering error and record
                                      diagnostics

  Browser cannot initialize WebGL     Explain 3D is unavailable and offer
                                      2D if supported

  User refreshes during processing    Allow status retrieval using job ID

  Generation takes unusually long     Keep user informed and provide
                                      recoverable status
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 14. Content and interface copy

The website should communicate that it is a prototype with limited
supported concepts.

**Suggested landing headline:**

"Turn STEM diagrams into interactive experiences."

**Supporting text:**

"Upload a textbook illustration or enter a concept. Explore how it works
through interactive 2D and 3D visualizations."

**Upload instruction:**

"Drop a textbook image here, or browse your device. You can also enter a
topic without uploading an image."

**Generate button:**

"Generate visualization"

**Suggested processing stages:**

-   Understanding your input
-   Identifying the concept
-   Planning the visualization
-   Preparing the interactive scene

**Unsupported-input message:**

"We couldn't confidently create a visualization for this input yet. Try
adding more context or choosing a supported topic."

The viewer should display a note when a model is simplified or
illustrative rather than a full scientific simulation.

------------------------------------------------------------------------

## 15. Privacy and content handling

The prototype should:

-   Tell users uploaded images are processed to generate visualizations.
-   Avoid making uploaded textbook images publicly accessible.
-   Store images and generated assets using controlled access.
-   Define a configurable retention policy for uploads and results.
-   Avoid using uploaded content for unrelated purposes.
-   Avoid reproducing an entire textbook page as the generated output.
-   Focus the generated experience on the underlying concept and its
    explanation.

Copyright, permissions and content-retention policies should be reviewed
before public or commercial launch.

------------------------------------------------------------------------

## 16. Delivery milestones

Indicative schedule for a small, focused development effort:

  -----------------------------------------------------------------------
  Stage                   Indicative timing       Deliverable
  ----------------------- ----------------------- -----------------------
  1\. Foundation          Week 1                  Next.js app (App
                                                  Router, TypeScript),
                                                  Route Handlers,
                                                  PostgreSQL schema and
                                                  migrations, object
                                                  storage, upload flow,
                                                  Inngest setup and
                                                  initial specification
                                                  schema (Zod/JSON
                                                  Schema)

  2\. AI pipeline         Weeks 2--3              Provider-agnostic AI
                                                  service layer;
                                                  image/text
                                                  understanding,
                                                  planning, structured
                                                  generation and
                                                  validation as Inngest
                                                  workflow steps; job
                                                  status and retries

  3\. Rendering engine    Weeks 3--4              SVG renderer, Three.js
                                                  renderer, primitives,
                                                  camera controls,
                                                  animation and selection

  4\. End-to-end demo     Weeks 5--6              Integrated workflow,
                                                  initial templates,
                                                  explanations, testing
                                                  and error handling
  -----------------------------------------------------------------------

The schedule assumes a small team and reuse of suitable assets. Complex
custom modelling or extensive scientific validation may extend the
timeline.

------------------------------------------------------------------------

## 17. Definition of done

-   [ ] User can open the website without creating an account.
-   [ ] User can upload a supported image.
-   [ ] User can submit a text-only topic.
-   [ ] User can add optional context and select renderer preference.
-   [ ] Backend creates and tracks an asynchronous generation job.
-   [ ] AI identifies at least the initial supported concepts.
-   [ ] AI produces a structured Visualization Specification.
-   [ ] Backend validates the specification before returning it.
-   [ ] A supported 2D specification renders in the browser.
-   [ ] A supported 3D specification renders through Three.js.
-   [ ] 3D camera controls work.
-   [ ] Animation playback and reset work for supported scenes.
-   [ ] Component selection and explanations work for supported scenes.
-   [ ] At least three demo scenarios are available.
-   [ ] Five different illustrations of one supported concept can map to
    the same reusable template.
-   [ ] Unsupported inputs and generation failures are handled clearly.
-   [ ] No arbitrary AI-generated executable code runs in the browser.
-   [ ] Demo is tested in target desktop browsers.

------------------------------------------------------------------------

## 18. Open product and technical decisions

Decisions 1 to 7 remain open, except that decision 4 is partly resolved.

1.  **AI provider and model:** Select a multimodal model that accepts
    images and supports reliable structured output. Keep the provider
    replaceable.
2.  **Initial 3D asset strategy:** Decide whether the two-stroke engine
    uses a custom GLB, a licensed/open asset adapted by the team, or a
    simpler procedural model.
3.  **Initial template count:** Confirm whether the first demo includes
    three templates (engine, electric field and pendulum), or the engine
    as a dedicated template with two simpler primitive-based examples.
4.  **Image upload limits:** *Partly resolved:* the maximum file size is
    10 MB (§20.4). Still open: maximum image dimensions, based on provider
    and storage constraints.
5.  **Generation retention:** Decide how long prototype uploads and
    results are retained.
6.  **Scientific review:** Identify who reviews the initial mechanical
    and physics templates.
7.  **Renderer selection policy:** Define when automatic selection may
    override a user's preference and how that decision is communicated.
Decisions 8 to 14 are resolved. See §20 for the full decisions.

8.  **ORM:** *Resolved:* Drizzle ORM, including migrations (§20.1).
9.  **Schema source of truth:** *Resolved:* Zod is hand-maintained.
    JSON Schema is generated from it (§20.2).
10. **Hosting and Inngest mode:** *Resolved:* managed Node.js-compatible
    hosting and managed Inngest. Each AI step must fit the runtime's
    execution limit (§20.3).
11. **Upload path:** *Resolved:* the browser uploads directly to object
    storage with a signed URL after the Route Handler validates and
    authorises the upload (§20.4).
12. **Rate limiting store:** *Resolved:* PostgreSQL (§20.5).
13. **Status delivery:** *Resolved:* HTTP polling. SSE is deferred
    (§20.6).
14. **Object storage provider:** *Resolved:* Cloudflare R2. Upload URLs
    expire after 10 minutes, and download/view URLs after 15 minutes
    (§20.7).

------------------------------------------------------------------------

## 19. Recommended implementation order

1.  Define the Visualization Specification schema and supported
    behaviour types.
2.  Build a small Three.js renderer that can load a hand-authored
    specification.
3.  Build a small SVG renderer that can load a hand-authored 2D
    specification.
4.  Implement the Next.js Route Handlers, upload handling to object
    storage, and the Inngest-backed asynchronous job lifecycle. The
    generation ID returns immediately and status is persisted in
    PostgreSQL.
5.  Integrate AI concept understanding and visualization planning.
6.  Generate structured specifications and validate them.
7.  Implement the first reusable templates and domain-specific
    behaviours.
8.  Connect the complete upload-to-visualization workflow.
9.  Test with multiple textbook illustrations and refine prompts and
    templates.

**Critical implementation principle:** Prove that a hand-authored
specification renders correctly before relying on AI to generate it.
This separates renderer defects from AI-generation defects and makes the
prototype easier to debug.

------------------------------------------------------------------------

## 20. Resolved technical decisions

These decisions are the default implementation direction for the
prototype. They resolve §18 decisions 8 to 14. Do not introduce
alternative technologies without a clear technical reason and explicit
approval.

| Area | Decision |
|---|---|
| ORM | Drizzle ORM |
| Database | PostgreSQL |
| Validation source of truth | Zod |
| JSON Schema generation | Generate JSON Schema from Zod schemas |
| Next.js hosting | Managed Node.js-compatible hosting |
| Background workflows | Inngest |
| Inngest deployment | Managed Inngest initially |
| File uploads | Direct-to-object-storage using signed upload URLs |
| Rate limiting | PostgreSQL-backed rate limiting |
| Generation status updates | HTTP polling initially |
| Object storage | Cloudflare R2, behind an S3-compatible abstraction |
| Upload signed URL expiry | 10 minutes |
| Download/view signed URL expiry | 15 minutes |

### 20.1 Database and ORM

Use Drizzle ORM for PostgreSQL.

-   Define database schemas using Drizzle.
-   Use migrations for all database schema changes.
-   Keep database access in a dedicated data-access layer.
-   Avoid embedding complex SQL queries directly in API route handlers.
-   Use PostgreSQL transactions where multiple related operations must
    succeed atomically.

### 20.2 Validation and JSON Schema

Zod is the primary source of truth for application schemas.

-   Define Visualization Specification schemas using Zod.
-   Infer TypeScript types from Zod schemas.
-   Generate JSON Schema from Zod when required for AI structured
    outputs or interoperability.
-   Validate all AI-generated specifications at runtime using Zod.
-   Avoid independently maintaining equivalent Zod and JSON Schema
    definitions. `schemas/visualization-spec.v1.json` is a generated
    artifact and is never edited by hand.
-   Verify compatibility of the JSON Schema generation library with the
    Zod constructs used.

### 20.3 Hosting and background workflows

Use managed hosting for Next.js and managed Inngest for the prototype.

-   Next.js handles application requests and dispatches background
    events.
-   Inngest coordinates long-running generation workflows.
-   Keep workflow functions and shared business logic in the same
    repository.
-   Ensure each workflow step is independently recoverable where
    practical.
-   Configure timeouts and retries explicitly.
-   Never assume that Inngest automatically removes execution limits
    imposed by the hosting environment.
-   Ensure individual AI operations fit the execution limits of their
    actual runtime.
-   If a particular AI operation exceeds those limits, use an execution
    environment suitable for longer-running work rather than increasing
    HTTP request timeouts indefinitely.

### 20.4 File uploads

Use direct-to-object-storage uploads instead of proxying image binaries
through Next.js.

Expected flow:

1.  The frontend requests an upload authorization from Next.js.
2.  Next.js authenticates the user and validates the requested file
    metadata.
3.  Next.js generates a short-lived signed upload URL.
4.  The frontend uploads the file directly to object storage.
5.  The frontend submits the resulting object key when creating a
    generation.
6.  The backend verifies the object exists and validates its actual
    content before processing.

Do not trust client-supplied object keys, file extensions, content
types, or ownership claims.

Use private buckets only. No object is publicly readable.

-   The server generates every object key (for example
    `uploads/{uploadId}/original`). Clients never choose keys or paths.
-   Each upload authorization creates an upload record in PostgreSQL
    (status `pending`). The generation request references that upload
    record. The backend resolves the object key from the record and
    rejects keys or IDs that it did not issue, that have expired, or
    that are already consumed.
-   A signed upload URL is scoped to a single object key and declared
    content type, and expires after 10 minutes.
-   Before an upload is used, the backend reads the stored object and
    checks the following:
    -   the object exists
    -   the actual size is within limits
    -   the file type, detected from its bytes rather than its name or
        declared type, is allowed
    -   the image dimensions are within limits
-   Only then is the upload marked `verified`. Failed checks produce a
    clear user-facing error (IN-08), and the object is deleted.
-   Unverified uploads that are never used are removed by the retention
    policy (§18 decision 5).
-   The maximum upload size is 10 MB (10 × 1024 × 1024 bytes).
    -   Enforce it in three places: when validating the upload
        authorization request, in the signed upload constraints where R2
        supports them, and again on the stored object.
    -   Keep the value in configuration. The UI copy ("up to 10 MB") must
        match it.
    -   Allowed types are JPEG, PNG and WebP (§5.1).
-   Maximum image dimensions remain open (§18 decision 4).

### 20.5 Rate limiting

Track rate limits in PostgreSQL. No Redis or separate limiter service is
used for the prototype.

-   Rate-limit at least upload authorization and generation creation.
-   Key limits by client identifier and action. Without user accounts,
    the client identifier is a hash of the client IP address. Do not
    store raw IP addresses.
-   Increment counters with a single atomic statement (for example an
    upsert on a fixed time window), so that concurrent requests cannot
    exceed the limit.
-   Return `429` with a `Retry-After` header and a clear message when a
    limit is reached.
-   Periodically delete expired rate-limit rows.
-   Keep rate limiting behind a small interface, so that the store can be
    replaced later without changing route handlers.

### 20.6 Generation status updates

Use HTTP polling of `GET /api/v1/generations/{id}` for the prototype.

-   Poll at a modest interval (about 2 seconds), with backoff for long
    runs.
-   Stop polling when the generation reaches a terminal status
    (`completed` or `failed`).
-   Status is read from PostgreSQL, the source of truth. It is never read
    from Inngest's internal state.
-   SSE is deferred. Adopt it only if polling proves inadequate.

### 20.7 Object storage

Use Cloudflare R2 through its S3-compatible API.

-   Access storage only through the storage abstraction
    (`server/storage/`). No other module imports the S3 client or
    depends on R2-specific behaviour.
-   Configure the endpoint, bucket and credentials through validated
    environment variables. Local development uses an S3-compatible local
    store such as MinIO.
-   Upload signed URLs expire after 10 minutes.
-   Download and view signed URLs expire after 15 minutes.
-   Generate download URLs on demand, when a result is requested. Never
    persist signed URLs in the database or in Visualization
    Specifications. Specifications reference assets by ID or storage
    key.
-   Keep expiry values in configuration, not scattered through the code.
