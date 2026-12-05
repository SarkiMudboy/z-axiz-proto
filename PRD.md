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

Visualizations are assembled from trusted, reusable parts. A
**template** provides the structure of a concept, such as a two-stroke
engine. Reusable **modules** add learning features to it, such as gas
flow or combustion. The AI works out which features the student asked
for and chooses the template and the compatible modules that provide
them. When nothing registered can provide a requested feature, the
system says so rather than faking it. This lets one template support
many variations of a request without a new template for each.

### 1.2 Product proposition

> Upload a STEM illustration or enter a concept, then explore it as an
> interactive 2D or 3D learning experience.

### 1.3 Product principles

1.  Understand the input before rendering.
2.  AI generates a structured specification, not executable JavaScript
    or Three.js code.
3.  Reuse trusted templates, and compose them with registered modules,
    rather than building a new template for every variation.
4.  Use supported primitives as a fallback for suitable simple concepts.
5.  Make outputs interactive, not merely animated.
6.  Prioritize scientific clarity and disclose simplifications. Never
    present an illustrative or simplified animation as a physics-based
    simulation (§21.8).
7.  Keep the visualization specification independent of any one
    renderer.
8.  Build a small number of polished examples rather than broad,
    unreliable subject coverage.
9.  Never invent capabilities. If no template or registered module can
    provide a requested feature, say so clearly. Never drop it silently.

### 1.4 Core concepts

These terms are used throughout this document. §21 defines them in
full.

-   **Template:** a trusted definition of the overall structure and
    domain of a visualization, such as a two-stroke engine, an electric
    field or a pendulum. It declares its scene objects, its built-in
    (core and optional) capabilities, and the interfaces that modules can
    attach to.
-   **Module:** a reusable, independently versioned, trusted capability
    that can be attached to any template exposing a compatible
    interface. Examples: piston and crankshaft motion, gas flow,
    combustion, temperature visualization. A module is not tied to one
    template.
-   **Capability:** a named learning feature from a fixed, registered
    vocabulary, for example `flow.gas`. Templates and modules declare the
    capabilities they provide. The AI maps the student's requests to
    capabilities.
-   **Visualization Instance:** the final configured visualization. It
    combines one template version with selected module versions, their
    configurations and their bindings to scene objects. It is described
    by a validated Visualization Specification (§10).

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
-   Compose templates with reusable modules to support requested learning
    features without a new template for each variation.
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
8.  Requested learning features are mapped to registered capabilities.
    Features that no template or module provides are reported as
    unsupported or partial, never silently dropped or faked.
9.  At least one module is configured and bound to a template through a
    declared interface. Its reuse is verified against a second
    compatible template, or a test-only template that implements the
    same interface (§21.9).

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

  Capability mapping for                                             80%+
  supported feature requests     

  Unsupported-feature honesty        100% of boundary test requests
                                   reported as unsupported or partial;
                                              none silently dropped
  -----------------------------------------------------------------------

The boundary test set is a fixed list of requests that no registered
template or module can provide, for example "show the equipotential
lines" on the electric-field template. It is maintained alongside the
supported test cases.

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
-   Template and module registries, template capability declarations,
    module manifests and configuration schemas (§21).
-   A small set of reusable, trusted modules (§9.4).
-   Capability planning and module selection by AI, with deterministic
    module composition, dependency resolution and object bindings.
-   Independent template and module versioning.
-   Clear reporting of requested features that cannot be provided.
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
-   AI-generated Three.js or SVG code.
-   AI-generated executable module implementations.
-   AI autonomously modifying existing templates.
-   Automatic publication of AI-created modules, and autonomous
    capability development (see §22 for the future direction).
-   Community-created modules and a module marketplace.
-   General-purpose, high-fidelity physics simulation, including
    physics-based modules such as CFD or combustion modelling (§21.8).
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
-   "Show the gas flow through the ports."

This field is optional.

Instructions often ask for specific learning features. The system maps
each one to a registered capability, or reports it as unsupported
(§21.7). It never quietly ignores an instruction.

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
3.  Planning the visualization: choosing a template and the modules for
    the requested features.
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
    output is illustrative rather than a full physical simulation. Show
    the fidelity level (§21.8), including module-specific assumptions.
9.  **Request coverage notice:** List any requested features that are
    not shown or only partly shown, with a short reason. For example:
    "Not shown: equipotential lines. This visualization doesn't support
    them yet."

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
                          template, and the       
                          compatible modules      
                          selected for it, when   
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

  VG-13                   Extract the learning    P0
                          features requested in   
                          the input and           
                          instructions.           

  VG-14                   Map each requested      P0
                          feature to a capability 
                          from the registered     
                          vocabulary, or mark it  
                          unsupported.            

  VG-15                   Compare the required    P0
                          capabilities with the   
                          template's built-in     
                          capabilities, and       
                          select compatible       
                          modules for the rest.   

  VG-16                   Propose module          P0
                          configuration and       
                          bindings to scene       
                          objects.                

  VG-17                   Record request coverage P0
                          (provided, partial or   
                          unsupported) for every  
                          requested feature.      

  VG-18                   Never invent            P0
                          capabilities, modules   
                          or bindings, and never  
                          silently drop a         
                          requested feature.      
  -----------------------------------------------------------------------

§21.7 describes the capability-aware generation pipeline behind VG-13 to
VG-18.

### 7.4 Template, module and component system

A template does not have to implement every capability itself. It
provides the structure of a concept and its core capabilities. Further
capabilities can come from compatible modules (§21).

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
                          its scene components,   
                          built-in behaviours and 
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

  TP-09                   Each template declares  P0
                          its core and optional   
                          capabilities.           

  TP-10                   Each template declares  P0
                          the interfaces (object  
                          roles and signals) that 
                          modules can bind to.    
  -----------------------------------------------------------------------

  -----------------------------------------------------------------------
  ID                      Requirement             Priority
  ----------------------- ----------------------- -----------------------
  MO-01                   Provide a registry of   P0
                          registered, trusted     
                          modules.                

  MO-02                   Each module has a       P0
                          manifest validated with 
                          Zod (§21.3).            

  MO-03                   Modules are versioned   P0
                          independently of        
                          templates. Published    
                          versions are immutable. 

  MO-04                   Each module declares    P0
                          the capabilities it     
                          provides, the           
                          interfaces it needs,    
                          its dependencies and    
                          its renderers.          

  MO-05                   Module configuration is P0
                          validated against the   
                          module's own schema.    

  MO-06                   A module can attach to  P0
                          any template that       
                          exposes a compatible    
                          interface, with no      
                          template-specific code  
                          in the module.          

  MO-07                   Each module declares    P0
                          its fidelity level.     

  MO-08                   Each module has a       P0
                          trusted implementation  
                          for every renderer it   
                          declares.               

  MO-09                   Module dependencies are P0
                          resolved                
                          deterministically by    
                          application code, not   
                          by AI.                  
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

  VA-08                   Validate that every       P0
                          referenced template and   
                          module version exists in  
                          its registry.             

  VA-09                   Validate module           P0
                          compatibility with the    
                          template's interfaces and 
                          the selected renderer.    

  VA-10                   Validate that all module  P0
                          dependencies are present, 
                          with no cycles or         
                          conflicts.                

  VA-11                   Validate bindings: every  P0
                          required role is bound to 
                          an existing object of an  
                          allowed type.             

  VA-12                   Validate each module's    P0
                          configuration against its 
                          schema.                   

  VA-13                   Validate request          P0
                          coverage: every           
                          "provided" entry names a  
                          capability that the       
                          template or an included   
                          module actually provides. 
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

  RE-13                   Render module output    P0
                          only through the        
                          registered, trusted     
                          implementation for the  
                          active renderer.        

  RE-14                   Show a request coverage P0
                          notice for unsupported  
                          or partly supported     
                          features.               

  RE-15                   Show the fidelity level P1
                          of the visualization    
                          and module-specific     
                          assumptions.            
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
9.  AI identifies the concept, components, relationships and requested
    learning features.
10. Planner selects a suitable template and works out the capabilities
    the request needs.
11. Planner adds compatible modules for capabilities the template does
    not provide, then configures and binds them.
12. Backend validates the generated specification, including module
    compatibility, dependencies and bindings.
13. Frontend receives the completed result.
14. Three.js renders the interactive model.
15. Student rotates and zooms the model, plays the animation and selects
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

### Journey 6: Request a feature beyond the template

1.  Student uploads an engine diagram and writes "Show how the gas flows
    and where it gets hottest."
2.  AI identifies the two-stroke engine and two requested features: gas
    flow and temperature.
3.  Planner finds that the template provides neither feature itself. It
    adds the registered gas-flow module, which binds to the template's
    gas-volume interface.
4.  If no temperature module is registered or compatible, the planner
    records temperature as unsupported, with a reason.
5.  Backend validates the composed specification and the coverage
    record.
6.  Viewer shows the engine with gas flow and a notice: "Not shown:
    temperature. This visualization doesn't support it yet."

**Acceptance criteria:** Supported features are provided by the template
or a compatible module; no unsupported feature is faked or silently
dropped; the coverage notice matches the stored coverage record. If the
only thing the student asked for cannot be provided, the result is the
unsupported state from Journey 5, not a visualization that ignores the
request (§21.7).

------------------------------------------------------------------------

## 9. Initial supported concepts and demo scenarios

Prioritize a small number of polished examples.

| Concept | Preferred output | Initial modules | Demonstrates |
|---|---|---|---|
| Two-stroke engine | 3D | Piston and crankshaft motion, gas flow; combustion if capacity permits (§9.4) | Complex mechanical template, component relationships, synchronized animation and module composition |
| Electric field around charges | 2D initially; 3D as an extension | None. Built-in capabilities only | Field visualization and configurable scientific objects |
| Simple pendulum | 2D | None. Built-in capabilities only | Motion, adjustable parameters and animation controls |

A basic electric circuit or pulley system may be a fourth example if
capacity permits.

Templates are not expanded until the end-to-end workflow is proven. A
four-stroke engine template is the natural next template, because it
would reuse the engine modules from §9.4. It is not part of the initial
prototype.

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

The template provides the engine's structure: scene objects, labels,
learning stages, camera and port geometry. It exposes the engine
interfaces in §9.4. Piston and crankshaft motion and gas flow come from
modules bound to those interfaces, so a later engine template can reuse
them. Combustion is added through a module when it is implemented.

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

### 9.4 Initial engine modules

These are candidate reusable modules for the engine demonstrations.
They are not all required immediately. Build the smallest set that
delivers a polished two-stroke demo: the P0 modules first, then
combustion. Define the others only when a template needs them.

Every module is a trusted application implementation. The AI selects,
configures and binds registered modules. It never generates module code.

| Module | Capability | Fidelity (§21.8) | Binds to (template interface) | Priority |
|---|---|---|---|---|
| Piston and crankshaft motion | `motion.piston_crank` | Educational: exact slider-crank kinematics | `engine.crank_train`: crank, rod, piston, cylinder. Provides the `crank_angle` signal. | P0 |
| Gas flow | `flow.gas` | Illustrative: coloured regions and direction arrows, timed to crank angle and port state | `engine.gas_volumes` and `engine.ports`. Needs `crank_angle`. | P0 |
| Combustion | `process.combustion` | Illustrative: spark and expanding flame front | `engine.combustion_chamber`. Needs `crank_angle`. | P1 |
| Valve operation | `mechanism.valve_timing` | Educational: open/closed timing driven by crank angle | `engine.ports` (two-stroke ports and reed valve); later `engine.valves` (four-stroke poppet valves) | P1 |
| Fuel flow and injection | `flow.fuel` | Illustrative | `engine.fuel_system` (injector or carburettor). The initial two-stroke template does not expose it. | P2, deferred |
| Temperature visualization | `thermal.temperature` | Illustrative: colour by cycle stage, not computed | `engine.gas_volumes`. Needs `crank_angle`. | P2, deferred |

Notes:

-   The engine interfaces (`engine.crank_train`, `engine.gas_volumes`,
    `engine.ports`, `engine.combustion_chamber`) are defined once and
    versioned (§21.4). Any engine template that implements them can use
    these modules.
-   Until a second engine template exists, reuse is verified with a
    minimal test-only template that implements the same interfaces
    (§21.9).
-   A temperature module must be labelled illustrative. It must not show
    numeric temperatures, which would suggest a computed result.
-   The electric-field and pendulum templates use built-in capabilities
    only. Moving their behaviours into modules is not required until a
    second template needs them.

------------------------------------------------------------------------

## 10. Visualization Specification requirements

The Visualization Specification is the contract between the AI pipeline
and the rendering engine. It must be versioned and renderer-independent.
It describes one Visualization Instance: a template version, the
selected module versions, their configuration and their bindings
(§1.4).

The schema is defined in Zod, which is the source of truth. TypeScript
types are inferred from it, and the JSON Schema is generated from it
(§20.2). The specification never contains executable JavaScript,
generated renderer code, or a path from which code could be loaded.

### 10.1 Required top-level sections

The initial schema should support:

-   `schema_version`
-   `id`
-   `title`
-   `concept_id`
-   `template`: the exact template ID and version
-   `renderer`
-   `metadata`, including the fidelity level (§21.8)
-   `scene`
-   `objects`
-   `relationships`
-   `modules`: the selected module IDs and exact versions, their
    configuration and their bindings (§10.6)
-   `behaviors`
-   `animations`
-   `interactions`
-   `labels`
-   `learning_stages`
-   `assets`
-   `request_coverage`: how each requested feature was handled (§10.7)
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
implementations. A behaviour is a low-level motion or display
primitive. A template may use behaviours directly for its built-in
capabilities, and a module may package behaviours as part of a
capability. Initial types may include:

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

A specification pins exact template and module versions. It is always
rendered with those versions, never silently upgraded. If a pinned
version is no longer available, the viewer shows the unsupported-version
state (§21.6).

### 10.6 Modules and bindings

Each entry in `modules` is one module instance:

-   `id`: unique within the specification, sharing the namespace of
    object IDs.
-   `module`: the module ID and exact version.
-   `config`: validated against that module version's configuration
    schema.
-   `bindings`: maps each role the module requires to scene-object IDs.
    A role may take one object or a list, as the interface defines.

Illustrative example:

``` json
{
  "template": { "id": "two-stroke-engine", "version": "1.1" },
  "modules": [
    {
      "id": "motion",
      "module": { "id": "piston-crank-motion", "version": "1.0" },
      "config": { "crank_radius": 0.42, "rod_length": 1.55, "start_angle_deg": 180 },
      "bindings": {
        "crank": "crankshaft",
        "rod": "connecting-rod",
        "piston": "piston",
        "cylinder": "cylinder"
      }
    },
    {
      "id": "gas",
      "module": { "id": "gas-flow", "version": "1.0" },
      "config": { "phases": ["intake", "compression", "exhaust", "transfer"], "arrows": true },
      "bindings": {
        "chamber": "cylinder",
        "crankcase": "crankcase",
        "exhaust_port": "exhaust-port",
        "transfer_port": "transfer-port"
      }
    }
  ]
}
```

Modules refer to scene objects only through bindings. Learning stages,
labels and interactions may refer to module instance IDs, for example
to show the gas-flow module only during certain stages.

### 10.7 Request coverage

`request_coverage` records how each feature the student requested was
handled. Each entry contains:

-   `request`: the feature, in short plain language, for example "gas
    flow".
-   `essential`: whether it is the main point of the request.
-   `status`: `provided`, `partial` or `unsupported`.
-   `capabilities`: the capability IDs involved, from the registered
    vocabulary. Empty when the feature maps to none.
-   `provided_by`: the template or module instance IDs that provide it.
    Required for `provided` and `partial`.
-   `explanation`: a short, student-facing reason. Required for `partial`
    and `unsupported`.

The viewer uses this record for the request coverage notice (§6.3). It
is validated by VA-13. A hand-authored specification with no requested
features may leave it empty.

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
    -   capability planning and module selection
    -   module composition and dependency resolution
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
-   The visualization engine, templates, modules, AI integration and
    rendering layers are modular and independent of each other.
-   The template and module registries are defined in application code,
    not in the database. They are bundled with the application and are
    never loaded from user, AI or database input (§21.3).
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
   │                         understand → select template →
   │                         plan capabilities → compose modules →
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
      modules/                  # trusted renderer implementations, keyed by module ID and version
  visualization-engine/         # isomorphic: no React, Next.js or Three.js imports
    schema.ts                   # Zod schema for the Visualization Specification
    types.ts
    parser.ts
    validator.ts
    behavior-registry.ts
    capabilities.ts             # the fixed capability vocabulary
    interfaces.ts               # versioned template interfaces: roles and signals
  templates/                    # isomorphic: template definitions and registry
    two-stroke-engine/
  modules/                      # isomorphic: module manifests, config schemas,
                                # deterministic logic and the module registry
    piston-crank-motion/v1/
    gas-flow/v1/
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
    planning/                   # template matching, capability planning, module resolution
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
-   `templates/` and `modules/` depend only on `visualization-engine/`.
    A module never imports a template, and a template never imports a
    module. They meet only through interfaces.
-   `renderers/` depends on `visualization-engine/`, `templates/` and
    `modules/` only.
-   `server/` must not import `next/*` or `inngest`.
-   `inngest/functions/` and `app/api/` are thin adapters over
    `server/`.

### 11.6 AI integration

Access the AI provider through a **provider-agnostic TypeScript service
layer** (`server/ai/provider.ts`). This lets models and providers change
without rewriting the pipeline. Provider SDKs are imported only inside
`server/ai/providers/`.

Separate the AI pipeline into:

1.  Input understanding: concept, components, relationships and
    requested learning features.
2.  Template selection.
3.  Capability planning and module selection.
4.  Specification generation: template configuration, module
    configuration and bindings.
5.  Optional correction/review.

Use structured output where supported, driven by the specification's
JSON Schema. All output must still be validated by the backend (§11.8)
before it is persisted or returned.

The AI chooses only from what application code offers it:

-   **Capability vocabulary:** generated from the registries.
-   **Templates:** the registered templates.
-   **Modules:** candidates already filtered for compatibility.

Prompt context about capabilities, templates and modules is generated
from the registries, never written separately by hand. §21.7 sets out
which steps the AI performs and which are deterministic code.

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
    3.  template selection
    4.  capability planning and module selection
    5.  module composition: dependency resolution and binding
    6.  specification generation
    7.  validation, with a bounded correction attempt
    8.  persistence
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
    -   template and module versions exist in the registries
    -   module compatibility with the template and renderer
    -   module dependencies
    -   bindings
    -   each module's configuration
    -   request coverage

    These cover VA-01 to VA-13.
-   Template definitions and module manifests are themselves validated
    with Zod, in tests and at start-up. A malformed manifest fails the
    build rather than a generation.

### 11.9 Data storage

Use PostgreSQL, accessed through Drizzle ORM, for:

-   Generation jobs (status, stage, timings, failure details).
-   Input metadata.
-   Concept analysis.
-   Visualization metadata.
-   Visualization specifications (JSONB), including the pinned template
    and module versions.
-   The capability plan for each generation (requested features,
    capability mapping and module selection), for debugging.
-   Template metadata.

Template and module definitions themselves live in application code,
not in the database (§21.3).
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
| GET | `/api/v1/templates` | List supported templates, their capabilities and their interfaces |
| GET | `/api/v1/modules` | Optional (P2). List registered modules, their versions and the capabilities they provide |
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
-   Every template and module version referenced by a persisted
    specification remains available, so existing visualizations keep
    rendering after new versions are published (§21.6).

### 12.3 Security

-   Validate uploaded files by content and enforce size limits.
-   Never execute arbitrary AI-generated code.
-   Run module behaviour only through implementations registered in
    application code. A specification selects a registered module by ID
    and version. It can never supply code, a code path or an import
    location.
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
-   Template and module IDs and versions used.
-   Capability plan, including unsupported and partial requests.
    Their frequency shows which modules to build next.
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

  A requested feature has no          Generate the visualization and show
  template or module support          it as unsupported in the request
                                      coverage notice

  The essential request has no        Do not generate. Show the
  support                             unsupported state and record
                                      `unsupported_capability`

  Selected modules are                Bounded correction attempt, then
  incompatible, missing a             fail safely with diagnostics
  dependency or wrongly bound         

  Pinned template or module version   Show the unsupported-version state
  is unavailable                      and record diagnostics

  Module has no implementation for    Offer the other renderer if
  the requested renderer              supported; otherwise report it as
                                      unsupported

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

**Request coverage notice (example):**

"Not shown: equipotential lines. This visualization doesn't support
them yet."

**Fidelity labels:**

-   **Illustrative:** "Illustrative. Shows what happens, not exact values."
-   **Educational:** "Simplified model. Motion follows the real
    relationships, but some effects are left out."

Do not describe illustrative or educational output as a "simulation".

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

| Stage | Indicative timing | Deliverable |
|---|---|---|
| 1\. Foundation | Week 1 | Next.js app (App Router, TypeScript), Route Handlers, PostgreSQL schema and migrations, object storage, upload flow, Inngest setup and initial specification schema (Zod/JSON Schema). Capability vocabulary, template capability and interface declarations, and the module manifest schema. |
| 2\. Rendering engine and modules | Weeks 2--3 | SVG renderer, Three.js renderer, primitives, camera controls, animation and selection. Module registry; the P0 engine modules (piston and crankshaft motion, gas flow) as trusted implementations; dependency resolution, binding and compatibility validation. A hand-authored composed specification renders. |
| 3\. AI pipeline | Weeks 3--4 | Provider-agnostic AI service layer. Image/text understanding, template selection, capability planning and module selection, structured generation and validation as Inngest workflow steps. Request coverage recorded. Job status and retries. |
| 4\. End-to-end demo | Weeks 5--6 | Integrated workflow, initial templates and modules, explanations, the boundary test set for unsupported features, testing and error handling. Combustion module if capacity permits. |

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
-   [ ] Template and module registries exist. Every template declares
    its capabilities and interfaces, and every module has a
    Zod-validated manifest.
-   [ ] At least one module is composed with a template through
    validated bindings. It is reused with a second compatible template,
    or a test-only template implementing the same interfaces.
-   [ ] Module dependencies are resolved by code, and incompatible or
    missing modules are rejected by validation.
-   [ ] Specifications pin exact template and module versions, and
    published versions are never changed.
-   [ ] Every requested feature in the boundary test set is reported as
    unsupported or partial in the viewer. None is faked or silently
    dropped.
-   [ ] The viewer shows each visualization's fidelity level, and no
    illustrative or educational output is presented as physics-based.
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

Decisions 15 to 17 are new and open. They come from the template and
module architecture (§21).

15. **Capability granularity:** Agree how fine-grained capability IDs
    should be. For example, is "gas flow" one capability, or separate
    intake, transfer and exhaust capabilities? Coarser IDs are easier
    for the AI to map; finer ones allow more precise coverage reports.
16. **Version retention:** Decide how long old template and module
    versions are kept once no persisted specification references them.
    This is linked to decision 5.
17. **Essential-request judgement:** Decide whether the AI alone marks
    a request as essential (§10.7), or whether a rule also applies, for
    example "the first instruction is always essential".

------------------------------------------------------------------------

## 19. Recommended implementation order

1.  Define the Visualization Specification schema and supported
    behaviour types.
2.  Build a small Three.js renderer that can load a hand-authored
    specification.
3.  Build a small SVG renderer that can load a hand-authored 2D
    specification.
4.  Define the capability vocabulary, template capability and interface
    declarations, and the module manifest schema. Add `modules` and
    `request_coverage` to the specification.
5.  Extract the P0 engine modules (piston and crankshaft motion, gas
    flow) from the two-stroke template. Implement dependency resolution,
    binding and compatibility validation. Verify reuse with a test-only
    template.
6.  Hand-author composed specifications, including ones with
    unsupported requests, and confirm that they render and show the
    coverage notice.
7.  Implement the Next.js Route Handlers, upload handling to object
    storage, and the Inngest-backed asynchronous job lifecycle. The
    generation ID returns immediately and status is persisted in
    PostgreSQL.
8.  Integrate AI concept understanding, template selection and
    capability planning.
9.  Generate structured specifications, with module configuration and
    bindings, and validate them.
10. Connect the complete upload-to-visualization workflow.
11. Test with multiple textbook illustrations and the boundary test
    set. Refine prompts, templates and modules.

**Critical implementation principle:** Prove that a hand-authored
specification renders correctly before relying on AI to generate it.
This separates renderer defects from AI-generation defects and makes the
prototype easier to debug. The same applies to modules: a hand-authored
composed specification must render before AI is asked to compose one.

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

------------------------------------------------------------------------

## 21. Templates, modules and capabilities

This section defines the capability-aware architecture. It lets the AI
compose an existing template with compatible modules to support a
requested learning feature, rather than needing a new template for every
variation. §1.4 summarises the terms.

### 21.1 Concepts

-   **Capability:** a named learning feature, such as `motion.piston_crank`
    or `flow.gas`.
    -   Capability IDs come from a fixed vocabulary defined in code (a Zod
        enum). Each entry has a short description and a student-facing
        name.
    -   The AI cannot create capability IDs. A request that maps to no
        registered capability is unsupported.
-   **Template:** the overall structure and domain of a visualization. It
    declares:
    -   its scene objects;
    -   its built-in behaviours;
    -   its core and optional capabilities;
    -   the interfaces it exposes to modules.
-   **Interface:** a named, versioned contract that a template exposes,
    for example `engine.crank_train@1`. It defines:
    -   **roles:** named slots that must be bound to scene objects of
        allowed types, such as `piston` → an object of type `piston`;
    -   **signals:** deterministic values that modules may read, such as
        `crank_angle` or `cycle_phase`.
-   **Module:** a reusable, independently versioned, trusted capability.
    It attaches to any template that exposes the interfaces it needs.
    -   It contributes behaviour and visual output for the capabilities
        it provides.
    -   It is not tied to one template.
-   **Behaviour:** a low-level trusted primitive, such as rotation or
    harmonic motion (§10.3). Templates and modules both use behaviours.
-   **Visualization Instance:** one template version, plus the selected
    module versions, their configuration and their bindings. It is
    described by a validated Visualization Specification (§10).

### 21.2 Template capability declarations

Each template declares, in addition to TP-01 to TP-08:

-   **Core capabilities:** always provided by the template itself. For
    example, the two-stroke engine template provides the engine's
    structure, part selection and the operating-cycle stages.
-   **Optional capabilities:** provided by the template itself but able
    to be turned on or off through configuration.
-   **Interfaces:** the interfaces it implements, with its own object
    for each role and the signals it provides.
-   **Required capabilities:** capabilities the template cannot work
    without but does not provide itself. The planner always adds a
    module that provides them. For example, the two-stroke engine
    template requires `motion.piston_crank`; without it the engine
    would be a static model.

A template does not have to implement every capability that its
concept could show. A capability it lacks may come from a module, or be
reported as unsupported.

### 21.3 Module registry and manifest

The module registry is defined in application code and bundled with
the application. Modules are never loaded from the database, from a
specification or from AI output.

Every module version has a manifest, validated with Zod:

| Field | Purpose |
|---|---|
| `id` | Unique module ID, such as `gas-flow` |
| `name`, `description` | Human-readable name and summary. The description is also used in AI prompt context. |
| `version` | `MAJOR.MINOR` version of this module |
| `provides` | Capability IDs that this module provides |
| `renderers` | Supported renderers: `2d`, `3d` or both |
| `config_schema` | Zod schema for the module's configuration |
| `requires_interfaces` | Interfaces the template must expose, with compatible major versions |
| `compatible_templates` | Optional explicit allow-list of templates. Prefer interfaces. |
| `bindings` | Roles the module binds to: allowed object types, and whether one or many objects |
| `signals` | Signals the module reads, and signals it provides to other modules |
| `dependencies` | Other modules or capabilities required, with compatible versions |
| `fidelity` | `illustrative`, `educational` or `physics_based` (§21.8) |
| `implementation` | A reference to the trusted implementation for each renderer, as a key into the renderer's module registry |
| `assumptions`, `limitations` | Text added to the specification's assumptions and limitations when the module is used |
| `rules` | Optional deterministic checks specific to the module, for example "rod length at least 2.5 × crank radius" |

### 21.4 Interfaces, signals and bindings

-   Modules interact with a template only through interface roles and
    signals. A module never reads a template's internals or another
    module's internals.
-   Signals are computed deterministically from the shared animation
    clock. For example, `crank_angle` comes from the piston and
    crankshaft motion module. Gas flow and combustion read it, so all
    three stay synchronized.
-   Interfaces are versioned separately from templates and modules. A
    breaking change to roles or signals requires a new major interface
    version.
-   Bindings are explicit in the specification (§10.6). Application code
    may propose bindings automatically when a role has exactly one
    candidate object. The result is still validated.

### 21.5 Dependency resolution and composition

Composition is deterministic application code. The AI does not perform
it.

1.  Start from the modules the AI selected for missing capabilities.
2.  Add each module's required dependencies, choosing the latest
    compatible published version.
3.  Reject the plan if there is a cycle, a missing dependency, an
    interface the template does not expose, or an unsupported renderer.
4.  Reject the plan if two modules provide the same capability for the
    same bound objects, unless both manifests allow it.
5.  Bind roles to scene objects, and check object types and counts.
6.  Pin the exact resolved template and module versions in the
    specification.

A rejected plan goes back to the AI once, with the resolver's errors, as
part of the bounded correction (VA-06). If the plan is still invalid,
the generation fails safely.

### 21.6 Versioning and compatibility

-   Templates, modules and interfaces are versioned independently, as
    `MAJOR.MINOR`.
-   A published version is immutable. Any change to behaviour,
    configuration schema, bindings or output creates a new version. In
    the repository, each published version lives in its own folder, for
    example `modules/gas-flow/v1/`.
-   A major version changes when compatibility breaks: a configuration
    field is removed or renamed, a role or signal changes, or a
    dependency changes.
-   Specifications pin exact versions (§10.5). New generations use the
    latest compatible versions. Existing visualizations keep the
    versions they were created with.
-   A version stays in the registry while any persisted specification
    references it (§12.2, §18 decision 16).

### 21.7 Capability-aware generation pipeline

| Step | Performed by |
|---|---|
| 1\. Receive and analyse the user's image or text input | AI |
| 2\. Identify the concept, components, relationships and requested learning features, marking which are essential | AI |
| 3\. Select the most appropriate template from the registry | AI, from the registered list |
| 4\. Determine the capabilities each requested feature needs, from the vocabulary | AI, from the registered vocabulary |
| 5\. Compare the required capabilities with the template's core and optional capabilities | Code |
| 6\. Find compatible modules that can provide the missing capabilities | Code lists the candidates; AI chooses among them when there is more than one |
| 7\. Resolve module dependencies and the required scene-object bindings | Code; AI may propose bindings |
| 8\. Compose the template and the selected modules | Code |
| 9\. Generate the Visualization Specification: configuration, bindings, stages, labels, explanations and request coverage | AI, constrained by the generated JSON Schema |
| 10\. Validate the specification, module compatibility, dependencies, bindings and coverage | Code (VA-01 to VA-13) |
| 11\. Persist the validated specification | Code |
| 12\. Render the visualization with the appropriate renderer | Browser |

Rules for unsupported capabilities:

-   The system must not invent capabilities. A feature that no template
    or registered, compatible module provides is recorded as
    `unsupported`, with a student-facing reason.
-   If the template covers the concept and every essential request is
    provided, the generation completes. Non-essential unsupported or
    partial features appear in the request coverage notice.
-   If an essential request cannot be provided, the generation does not
    produce a visualization that ignores it. It ends in the unsupported
    state with failure category `unsupported_capability`.
-   A feature is `partial` when the specification can express it but the
    output conveys it only in part. For example, a stage may focus on
    field strength but the renderer adds no extra emphasis.

### 21.8 Simulation fidelity

| Level | Meaning | Example |
|---|---|---|
| Illustrative | Visual indicators of what happens, without computed values | Arrows showing gas-flow direction; colour by cycle stage for temperature |
| Educational | Simplified, deterministic animation that follows the real relationships between parts | Slider-crank kinematics; small-angle pendulum; Coulomb field lines |
| Physics-based | Scientifically computed simulation | CFD, pressure and temperature fields, combustion modelling |

-   The initial prototype uses only illustrative and educational
    fidelity. No module in the prototype may declare `physics_based`.
-   Exact kinematics is still educational, not physics-based, because it
    models geometry, not forces, gas dynamics or heat transfer.
-   A visualization shows the lowest fidelity level among its template
    and modules. Module-specific assumptions are listed with the other
    assumptions.
-   Never present simplified animation as a scientifically accurate
    simulation (§14).

### 21.9 Scope: implement now versus defer

**Implement in the initial prototype:**

-   Template registry.
-   Module registry.
-   Template capability and interface declarations.
-   Module manifests and configuration schemas.
-   Reusable, trusted modules: the P0 engine modules, then combustion if
    capacity permits (§9.4).
-   Capability planning and module selection by AI.
-   Module composition and configuration.
-   Module dependency resolution.
-   Module-to-scene-object bindings.
-   Compatibility and specification validation.
-   Independent template and module versioning.
-   Clear handling of unsupported capabilities, through request coverage.
-   Reuse verified against a second compatible template or a test-only
    template implementing the same interfaces.

**Explicitly defer:**

-   AI-generated executable module implementations.
-   AI autonomously modifying existing templates.
-   Automatic publication of AI-created modules.
-   Autonomous capability development.
-   AI-generated arbitrary Three.js or SVG code.
-   Community-created modules and a module marketplace.
-   Advanced physics-based simulation engines.

Do not expand the prototype into a general-purpose, autonomous
visualization development platform. Modules are added by developers, in
code, through normal review.

------------------------------------------------------------------------

## 22. Future direction: AI-assisted capability development

This section describes possible future architecture only. Nothing here
is implemented in the current prototype.

The request coverage records (§10.7) and capability-plan logs (§12.6)
show which features students ask for that the system cannot yet
provide. A future system could use them to help develop new
capabilities:

1.  AI identifies frequently requested missing capabilities.
2.  AI proposes a new module: manifest, configuration schema, interfaces
    and fidelity level.
3.  AI generates implementation candidates and tests.
4.  Candidates run only in an isolated environment, never in the
    production application.
5.  Each candidate must pass automated tests, compatibility validation
    and a scientific review of the concept it shows.
6.  A person approves the module before it is registered and published,
    through the same versioning rules as hand-written modules (§21.6).

The manifest, interface and validation model in §21 is designed so that
such modules could be added later without changing the specification
contract or the renderers.
