# Handoff Spec: Homepage

**Source:** Figma `ps8sDxMrzS3CSv0PftAZUy`, page `Homepage` (3:5). This is the approved design. The `P1-2 Hero study` page is not approved and is not in scope.
**Frames:** Desktop 1440 (`14:2`), Mobile 390 (`17:1468`), Menu open (`20:2747`), Composer states (`20:2790`), Status panel states (`20:3932`), Desktop with status ready (`49:33178`), How it works motion keyframes 01–04 (`20:4825`, `20:4862`, `20:4895`, `20:4932`).
**Target stack:** Next.js App Router, TypeScript, Tailwind CSS.
**Related:** PRD §6.1 (landing/input page), §6.2 (status panel), §7.1 (input), §7.7 (jobs), §14 (copy), §20.4 (uploads). Node IDs for each section are in `references/figma-design-links.md`.

Items marked **[OPEN]** are not settled by the design and need a decision. Items marked **[PROPOSED]** are my recommendation where the design is silent; treat them as the default unless someone objects.

---

## 1. Overview

The homepage is both the marketing page and the app's input surface. A student uploads a textbook diagram, or describes a concept, in the **Composer** in the hero. When they submit, the Composer is replaced in place by the **Status panel**, which polls the generation until it completes, then links to the viewer.

The rest of the page explains the product: how generation works, what the viewer does, which concepts are supported, and what the prototype's limits are. The tone is honest and modest. That's a product principle (PRD §1.3): the page must never overstate coverage.

Visual language: a "technical drawing" look. Warm paper surfaces alternate with near-black "depth" surfaces. Headings are set in Newsreader Light, with Geist Mono uppercase labels, hairline rails and drafting corner ticks. A single lime "signal" accent marks what's active or ready.

Section order and surfaces:

| # | Section | Surface | Desktop node | Mobile node |
|---|---|---|---|---|
| — | Header (sticky) | follows the section beneath | `14:3` | `17:1469` |
| 01 | Hero + Composer | paper | `14:29` | `17:1489` |
| 02 | How it works | paper (mobile: the second half switches to depth, `17:1657`) | `14:272` | `17:1653`, `17:1657` |
| 03 | Inside the viewer | depth | `16:757` | `19:2081` |
| 04 | Supported concepts | depth | `16:1372` | `19:2639` |
| 05 | Clear about what it knows (Limits & privacy) | paper | `16:1522` | `19:2757` |
| 06 | Closing call to action | paper | `16:1708` | `19:2954` |
| — | Footer | depth | `16:1731` | `19:2974` |

---

## 2. Design tokens

Define every token once as a CSS custom property, using the Figma variable names exactly. Then expose them to Tailwind through `@theme` (Tailwind v4) or `theme.extend` (v3). Components reference tokens only. No raw hex values in components.

### 2.1 Colour

| Token | Value | Usage |
|---|---|---|
| `--paper-base` | `#f5f5f3` | Page background on paper sections, header on paper |
| `--paper-raised` | `#ffffff` | Composer card, input fields, chips, specimen board |
| `--paper-sunken` | `#ecebe7` | Segmented-control track, dropzone, warning notice on paper |
| `--paper-line` | `#dad8d2` | Rails, section borders, dividers on paper |
| `--paper-line-strong` | `#bdbab2` | Card borders, input borders, chip borders |
| `--ink-primary` | `#111111` | Primary text, primary button fill, selected segment |
| `--ink-secondary` | `#4a4944` | Body copy, unselected segment label |
| `--ink-muted` | `#6f6d66` | Helper text, mono labels, notices |
| `--depth-canvas` | `#0b0b0b` | Deepest background (viewer canvas inset) |
| `--depth-base` | `#101010` | Depth section background, footer, concept card |
| `--depth-raised` | `#181817` | Product frame, concept stage, source block |
| `--depth-overlay` | `#212120` | Warning notice on depth, overlays |
| `--depth-line` | `#2c2b29` | Rails, dividers on depth |
| `--depth-line-strong` | `#43413d` | Card borders on depth |
| `--on-depth-primary` | `#f5f5f3` | Primary text on depth; label colour on ink buttons |
| `--on-depth-secondary` | `#bdbab3` | Body copy on depth |
| `--on-depth-muted` | `#85827b` | Mono labels and muted text on depth; collapsed accordion titles |
| `--signal-base` | `#d4f53c` | Accent: active tags (2D/3D), letter markers, active accordion bar, current progress, toggle on, focus ring |
| `--signal-ink` | `#111111` | Text on signal fills |
| `--feedback-warning` | `#b87512` | Warning icon on paper |
| `--feedback-warning-on-depth` | `#f2b544` | Warning icon on depth |
| `--viz-grid-floor` | `#2a2a28` | 3D grid floor illustration |
| `--viz-intake` | `#a3ae8a` | Engine illustration: intake charge |
| `--viz-combustion` | `#6e8a1a` | Engine illustration: combustion |
| `--viz-combustion-core` | `#a3be2a` | Engine illustration: combustion core |
| `--viz-exhaust` | `#5c5a55` | Engine illustration: exhaust |
| `--viz-field-line` | `#f5f5f3` | Electric-field lines |

**Missing tokens [OPEN]:**
- **Error red.** The composer and status error states use a red border, icon and text, but no variable exists. Add `--feedback-error` (and `--feedback-error-on-depth` if errors appear on depth) to Figma, then here.
- **Charge colours.** The positive (red) and negative (blue) charges in the electric-field figure are hardcoded fills in the SVG. Add `--viz-charge-positive` and `--viz-charge-negative` so the live 2D renderer can share them.

### 2.2 Typography

Fonts: **Newsreader** (Light 300), **Geist** (Regular 400, Medium 500), **Geist Mono** (Regular 400, Medium 500). Load all three with `next/font/google` and expose them as `--font-serif`, `--font-sans` and `--font-mono`.

Figma gives letter spacing as a **percentage of font size**. The px values below are already converted. Use them, not the raw Figma numbers.

| Token | Family / weight | Size / line height | Tracking | Usage |
|---|---|---|---|---|
| `display/xl` | Newsreader 300 | 80 / 80 | −2.4px (−3%) | Hero H1 |
| `display/xl-mobile` | Newsreader 300 | 44 / 46 | −1.1px (−2.5%) | Hero H1, mobile |
| `display/l` | Newsreader 300 | 56 / 60 | −1.4px (−2.5%) | Section H2s, CTA heading |
| `display/l-mobile` | Newsreader 300 | 34 / 38 | −0.68px (−2%) | Section H2s, mobile |
| `display/m` | Newsreader 300 | 36 / 42 | −0.54px (−1.5%) | Accordion titles, mobile menu links |
| `display/m-mobile` | Newsreader 300 | 26 / 32 | −0.26px (−1%) | Accordion titles, mobile |
| `heading/s` | Geist 500 | 20 / 28 | −0.1px (−0.5%) | Step titles, principle titles, viewer stage title |
| `heading/s-mobile` | Geist 500 | 18 / 26 | −0.09px | Same, mobile |
| `body/l` | Geist 400 | 18 / 28 | 0 | Intro paragraphs |
| `body/l-mobile` | Geist 400 | 17 / 26 | 0 | Intro paragraphs, mobile |
| `body/m` | Geist 400 | 16 / 24 | 0 | Step text, inputs, accordion descriptions |
| `body/s` | Geist 400 | 14 / 20 | 0 | Helper text, notices, legend, footer links |
| `ui/title` | Geist 500 | 16 / 24 | 0 | UI titles |
| `ui/label` | Geist 500 | 14 / 20 | 0 | Nav links, field labels, segment labels, section eyebrows |
| `label/m` | Geist Mono 400 | 12 / 16 | 0.72px (6%), **uppercase** | Figure captions, tags, chips, legend headings |
| `label/button` | Geist Mono 500 | 13 / 16 | 0.52px (4%), **uppercase** | All button labels |
| `data/m` | Geist Mono 400 | 14 / 20 | 0 | Data values (concept-card tiles, viewer property table) |
| `data/l-mobile` | Geist Mono 400 | 32 / 36 | −0.64px (−2%) | Concept-card formula (`E = kq / r²`), used at all sizes |

**Section eyebrow pattern.** Every section starts with `§0N` in `label/m` (`--ink-muted` or `--on-depth-muted`), then two spaces and the section name in `ui/label` (`--ink-secondary` or `--on-depth-secondary`). Examples: `§01  From the page to the model`, `§02  How it works`.

### 2.3 Spacing, radius, layout

| Token | Value |
|---|---|
| `--space-4` | 4px |
| `--space-8` | 8px |
| `--space-12` | 12px |
| `--space-16` | 16px |
| `--space-24` | 24px |
| `--space-32` | 32px |
| `--radius-xs` | 2px (buttons, inputs, chips, tags, segments, notices) |
| `--radius-s` | 6px (concept card, tiles, product frame, concept stage) |
| `--radius-m` | 10px (composer card, specimen board) |

Values used in the design that have no token: 20, 28, 40, 64, 72, 96, 128 and 160px. Add them as layout tokens **[PROPOSED]**: `--space-20`, `--space-28`, `--space-40`, `--space-64`, `--space-72` (page gutter), `--space-96`, `--space-128` (section padding), `--space-160` (CTA padding). Don't hardcode them.

---

## 3. Layout

### 3.1 Desktop grid (1440 frame)

- Page gutter: **72px** left and right. Content width **1296px**. Centre the page at a max width of 1440px **[PROPOSED]**. Above 1440px, the backgrounds go full width and the content stays 1296px.
- **Rails:** a 1px vertical line runs the full height of every section, 48px in from each edge of the 1440 frame (x = 48 and x = 1391). Use `--paper-line` on paper and `--depth-line` on depth. They're decorative (`aria-hidden`). Desktop only. Tie them to the 1440 container, not the viewport, so they stay aligned with the content.
- **Recurring two-column split:** 526px left, 746px right, with a 1px column divider at x = 610 (content x = 538). Used in the hero (introduction | composer) and in supported concepts (accordion | concept stage).
- **Heading rows** (§02, §03): left column 746 or 636px, right column 416px, bottom-aligned (`items-end`), `justify-between`.
- **Section vertical padding:** 128px top and bottom (§02–§05). Hero: 64px top, 96px bottom. CTA: 160px. Footer columns: 96px.
- **Gap from heading block to section content:** 64px.
- **Inside heading blocks:** 24px between eyebrow, H2 and intro.
- Section borders: each section after the hero has a 1px top border (`--paper-line` or `--depth-line`).

### 3.2 Mobile (390 frame)

- Page gutter: **20px**. Content width 350px.
- No rails, no column dividers. Everything is a single column.
- Section padding: 72px top **[PROPOSED]** (the eyebrow sits at y = 73), 64px bottom. Hero: 32px top, 64px bottom.
- Inside heading blocks: 20px gaps.

### 3.3 Breakpoints [PROPOSED]

Only 390 and 1440 are designed. Recommended behaviour:

| Breakpoint | Layout |
|---|---|
| `< 768px` (base) | Mobile layout, exactly as the 390 frame. Gutter 20px. |
| `768–1023px` (`md`) | Still the single-column mobile layout. Gutter 40px. The composer and cards can grow to a max width of 640px, centred. The header uses the mobile menu. |
| `≥ 1024px` (`lg`) | Desktop layout. Two-column splits switch on. Header shows the inline nav. Gutter 48px at 1024, rising to 72px by 1280 (`xl`). Columns are fluid: hero introduction about 41% and composer about 58% of the content width. Don't use fixed 526/746px. |
| `≥ 1440px` | Matches the design exactly. Content capped at 1296px. |

Have the designer review the 1024–1279 range (§02's four-panel strip and §05's annotated specimen are the tightest fits) **[OPEN]**.

---

## 4. Components

These are the Figma components the homepage uses. Build each as a React component in `src/components/` (UI primitives in `ui/`, homepage-specific ones in `home/` **[PROPOSED]**). There are no Code Connect mappings yet.

| Component | Figma | Variants / props | Notes |
|---|---|---|---|
| `Header` | `13:1118` | `device: desktop \| mobile`, `surface: paper \| depth` | Sticky. Its surface follows the section beneath it (paper over §01/02/05/06, depth over §03/04). Desktop: wordmark, `PROTOTYPE` tag, links (How it works, Concepts, Limits & privacy, all in-page anchors), `TRY IT ↓` secondary button. Height 72px, gutter 72px, nav gap 40px, link gap 32px. Mobile: 60px tall, wordmark + tag + `MENU` button. No account or community links. |
| `MobileMenu` | `20:2747` | open/closed | Full-screen sheet below the header. `CLOSE ×` replaces `MENU`. Three links in `display/m` with right arrows and hairline dividers. Pinned to the bottom: a full-width `TRY IT ↓` primary button and `z-axis is a prototype with limited concept coverage.` in `body/s`. |
| `LogoWordmark` | `13:1051` | `color: ink \| paper` | Use `references/icons/z-axis-logo-lowercase-{black,white}.svg`. Trimmed, 24px tall (about 83.4px wide). Ink on paper, paper on depth. |
| `Tag` | `4:118` | `style: outline-paper \| outline-depth \| signal`, `label` | `label/m`, padding 4/8, radius `xs`. Outline = status (`PROTOTYPE`, `MECHANICS`). Signal = ready/renderer (`2D`, `3D`). |
| `Button` | `5:79` | `variant: primary \| secondary \| ghost`, `surface: paper \| depth`, `size: M (44) \| L (52)`, `state: default \| hover \| disabled \| loading`, `icon?` | `label/button`, uppercase. Primary: ink fill with paper label (on depth: paper fill with ink label). Secondary: 1px ink outline (on depth: paper outline). Ghost: text only, 4px horizontal padding. Icon 16px, gap 10px. Padding 20px (M) or 24px (L). Hover styles are in §5.1. **Loading disables the button and shows a spinner** (prevents duplicate submits). Figma's disabled variants (`5:62`, `5:74`) exist for primary only. |
| `SegmentedControl` + `Segment` | `5:97`, `5:84` | `options` (2 or 3), `value`, `onChange` | Track: `--paper-sunken`, 2px padding, 2px gap, radius `xs`. Segments are 40px tall and share the width equally. Selected: `--ink-primary` fill with `--on-depth-primary` label. Unselected: transparent with `--ink-secondary` label. Unselected hover (`72:1564`): `--paper-raised` fill with `--ink-primary` label. The selected segment has no hover change. `ui/label`. Implement as a radio group (see §8). |
| `Dropzone` | `11:185` | `state: empty \| hover \| drag-over \| selected \| error`, `device: desktop \| touch` | See §5.1. Desktop height 232px. Touch height 176px. |
| `TextField` | `5:150` | `label`, `optional?`, `helper?`, `multiline?`, `error?` | Label row: `ui/label` plus `(optional)` in `--ink-muted`. Input 48px tall, padding 12/14, `--paper-raised`, 1px `--paper-line-strong` border, `body/m`, placeholder in `--ink-muted`. Multi-line input is 96px tall. **Hover (`72:1569`, `72:1577`): border becomes `--ink-muted`.** **Focus: ink border plus a 3px `--signal-base` ring.** Error: red border with an icon and message (never colour alone). |
| `TextLink` | `76:1573` | `type: nav \| footer \| inline`, `surface: paper \| depth` | Geist 14/20. Default, hover and focus states are in §5.1. Render as `<a>`. |
| `Notice` | `5:206` | `type: info \| privacy \| warning \| error`, `surface: paper \| depth` | 16px icon, 8px gap, `body/s`. Info (`info` icon) and privacy (`lock` icon) are inline with no background. Warning (`alert-triangle` icon) sits on `--paper-sunken` or `--depth-overlay` with 12px padding. Error is inline red. |
| `ExampleChip` | `5:159` | `name`, `renderer` | 36px tall, padding 0/12, `--paper-raised`, 1px `--paper-line-strong` border. Name in `body/s`, renderer in `label/m` muted. Hover (`72:1566`): fill `--paper-base`, border `--ink-primary`, renderer label `--ink-secondary`. Selected state shows a ✓ and an ink border (see the composer states). **Clicking fills the composer (text mode + renderer) and never auto-submits.** |
| `CornerTicks` | `4:129` | `surface` | Drafting registration marks: absolutely positioned, sized to the framed object, ticks 8px outside each corner. Decorative (`aria-hidden`). Supplied as SVG. |
| `StepBlock` | `13:1322` | `index`, `title`, `text`, `active?` | 1px ink top rule (this is also the progress line in the motion version), 16px top padding, 24px right padding, 12px gaps. Index in `label/m`, title in `heading/s`, text in `body/m` secondary. |
| `LegendItem` + `LetterMarker` | `13:1308`, `4:130` | `letter` (A–F), `title`, `text` | Marker: 20px signal circle with an ink mono letter. Items are separated by 1px `--depth-line` left borders, with 16px horizontal padding. |
| `AccordionItem` | `13:1209` | `state: collapsed \| expanded`, `title`, `renderer`, `description`, `features[3]` | Single-open accordion. Collapsed: title in `display/m` `--on-depth-muted`, outline tag, chevron-down, 20px vertical padding. Collapsed hover (`72:1593`): title becomes `--on-depth-primary` and the tag border `--on-depth-secondary` (tag label stays muted); use the hover variant's chevron colour. The expanded item has no hover change. Expanded: title `--on-depth-primary`, signal tag, chevron rotated 180°, 2px `--signal-base` left bar, 24px left padding, description, three feature lines (12px dash and `body/s`), and `TRY THIS EXAMPLE →` secondary button on depth. **That button fills the composer and does not auto-submit.** |
| `ConceptCard` | `13:1303` | `concept: engine \| field \| pendulum` | `--depth-base`, 1px `--depth-line-strong` border, radius `s`, 24px padding, 16px gap, 360px wide. Name and subject in `label/m`, renderer tag, formula in `data/l-mobile`, formula caption, a 2×2 grid of tiles (1px `--on-depth-primary` border, radius `s`, 12px padding), and a warning notice on depth. **The counts are placeholders until the templates are defined.** The pendulum period is correct for L = 1.00 m and g = 9.81. |
| `Principle` | `13:1304` | `index`, `title`, `text` | Same type stack as `StepBlock`, with no box. Used in the §05 callouts. |
| `SourceBlock` | `41:1430` | `filename`, `instruction`, `interpretation` | Presents the AI interpretation as an interpretation, not a fact (AI-09). Includes a restart link. |
| `StatusPanel` | see §5.2 | `state` | Replaces the composer in place. |
| `Footer` | `13:1173` | `device` | See §4.1. |
| Illustrations | `6:118`, `6:534`, and others | — | Export as SVG (see §9). Not built in code. |
| Icons | `4:*` | — | Lucide geometry with a 1.5px stroke. Use `lucide-react` (`Info`, `Lock`, `Upload`, `ArrowRight`, `ArrowDown`, `ArrowUp`, `ArrowLeft`, `ChevronDown`, `AlertTriangle`, `X`, `Check`, `Eye`, `Pause`, `RotateCcw`, `ZoomIn`, `Move`) with `strokeWidth={1.5}`. Sizes: 16px in buttons and notices, 20px in the accordion, 24px in the dropzone. For custom icons (`orbit`, `pan`, `reset-view`), export the SVGs from Figma. |

### 4.1 Footer

- **Desktop:** columns at 96px vertical padding. The brand block (660px wide) has the paper wordmark, the description `Turn STEM diagrams into interactive 2D and 3D visualizations.` (`body/s` secondary, 320px wide) and an outline-depth `PROTOTYPE` tag. Then two 220px link columns:
  - **Product:** How it works, Supported concepts, The viewer.
  - **About:** Limits & privacy, Privacy & uploads, Terms.
  - Column heads are `ui/label` primary; links are `body/s` secondary; 12px gap.
- **Bottom bar:** 1px `--depth-line` top border, 24px vertical padding. `© 2026 z-axis` on the left, `PROTOTYPE — LIMITED CONCEPT COVERAGE` in the centre, `BACK TO TOP ↑` on the right. All in `label/m`. Back to top is in `--on-depth-primary`.
- **Mobile:** stacked (681px tall). The bottom-bar items stack.
- **[OPEN]** `Privacy & uploads` and `Terms` have no destination pages. Until they exist, link `Privacy & uploads` to `#limits` and leave `Terms` out. Don't use dead `#` links.

---

## 5. States and interactions

### 5.1 Composer (`20:2790`)

The composer is a `<form>`. Structure, top to bottom, with 24px gaps:

1. **Mode** segmented control: `Upload an image` | `Describe a concept`. The default is image.
2. **Image mode:** the Dropzone. **Text mode:** a `Concept or question` textarea (placeholder `Show how a two-stroke engine works.`, helper `Keep it to one concept.`).
3. `Add an instruction (optional)` text field. Placeholder in image mode: `e.g. Focus on how the piston moves`. When a 2D example is chosen: `e.g. Create a 2D version`.
4. `Show it as` segmented control: `Automatic` | `2D` | `3D`. The default is Automatic. Helper text depends on the selection:
   - Automatic: `We'll recommend 2D or 3D for this concept.`
   - 3D chosen: `If 3D doesn't suit this concept, we'll explain why.`
   - 2D chosen: **[OPEN]** not designed. Mirror the 3D copy: `If 2D doesn't suit this concept, we'll explain why.`
5. `GENERATE VISUALIZATION →`: primary, size L, full width. Below it, a privacy notice: `Your image is only used to build your visualization and is never made public.`
6. A divider, then examples: `TRY A SUPPORTED EXAMPLE` with `3 CONCEPTS AVAILABLE` (desktop only), three example chips, and the coverage line `Coverage is limited while z-axis is a prototype. See what's supported ↓`. The link scrolls to `#concepts`.

Desktop card: 32px padding, `--paper-raised`, 1px `--paper-line-strong` border, radius `m`, corner ticks. Mobile card: 20px padding.

| Element | State | Behaviour |
|---|---|---|
| Dropzone | Empty (default) | Dashed 1px `--paper-line-strong` border on `--paper-sunken`. Upload icon, `Drop a textbook image here, or browse your device.` (the link is underlined), `You can also describe a topic without uploading an image.`, `JPG · PNG · WEBP — UP TO 10 MB`. The whole zone is clickable and opens the file picker. |
| Dropzone | Hover (`72:1585`, desktop only) | Same as empty, but the dashed border darkens to `--ink-muted`. Shows that the whole zone is clickable. |
| Dropzone | Drag-over | Solid 1px ink border, darker sunken fill. Copy becomes `Release to upload` with the formats line. Triggered by `dragenter`/`dragover` carrying files; reverts on `dragleave`/`drop`. |
| Dropzone | Selected | Contain-fit preview (**never cropped**) on the left, then filename, `1.2 MB · 1600×1200` in mono muted, `✓ Ready to generate`, and `REPLACE ↑` / `REMOVE ×` ghost buttons. The dimensions are read client-side for display only; the server re-validates (PRD §20.4). |
| Dropzone | Error: unsupported type | Red border, red error icon and text: `This file type isn't supported. Upload a JPG, PNG or WebP image.` The empty-state copy stays visible above it. |
| Dropzone | Error: too large | **[OPEN]** Not designed. Same treatment as unsupported type, with the copy `This image is larger than 10 MB. Choose a smaller file.` |
| Dropzone | Touch (mobile) | No drag copy. Upload icon, primary `CHOOSE AN IMAGE` button (full width), `Or describe a topic instead.`, formats line. |
| Form | No input on Generate | Inline red error above the Generate button: `Add an image or describe a concept to continue.` Move focus to the dropzone or textarea. Don't disable the Generate button. |
| Form | Submitting | Generate becomes `STARTING…` with a spinner. The entire form is visually dimmed and `disabled` (segments, fields, chips). This prevents duplicate submissions. The request sequence is: request an upload URL → upload to R2 → `POST /api/v1/generations` (PRD §20.4). |
| Example chip | Click | Switches to text mode and fills the textarea with the concept (for example `Show how a two-stroke engine works.`). Sets `Show it as` to the chip's renderer. Shows the chip as selected (✓, ink border). **Does not submit.** Moves focus to the textarea. |
| Example chip | Hover | Fill `--paper-base`, border `--ink-primary`, renderer label `--ink-secondary` (`72:1566`). |
| Mode switch | Toggle | Switching modes keeps each mode's input. A selected image isn't discarded if the user switches to text and back. Only the active mode's input is submitted. |

**Hover states.** These are designed in the component library (`72:*` variants). Apply them with `@media (hover: hover)` so touch devices don't get sticky hover. Turn hover off on disabled and loading buttons.

| Element | Figma | Hover |
|---|---|---|
| Primary button, paper and depth (M and L) | `72:1504`–`72:1519` | Fill becomes `--signal-base`; label and icon become `--signal-ink`. Same on both surfaces. |
| Secondary button, paper (M and L) | `72:1524`, `72:1529` | Fill `--paper-sunken`; the 1px `--ink-primary` border and label are unchanged. |
| Secondary button, depth (M and L) | `72:1534`, `72:1539` | Fill `--depth-overlay`; the 1px `--on-depth-primary` border and label are unchanged. |
| Ghost button, paper and depth (M and L) | `72:1544`–`72:1559` | Label is underlined, and the trailing icon moves 4px right (gap 10px → 14px, right padding 4px → 0, so the width doesn't change). |
| Unselected segment | `72:1564` | Fill `--paper-raised`, label `--ink-primary`. |
| Text field (single and multi-line) | `72:1569`, `72:1577` | Border `--paper-line-strong` → `--ink-muted`. |
| Example chip | `72:1566` | Fill `--paper-base`, border `--ink-primary`, renderer label `--ink-secondary`. |
| Dropzone (desktop) | `72:1585` | Dashed border `--paper-line-strong` → `--ink-muted`. |
| Accordion item, collapsed | `72:1593` | Title `--on-depth-muted` → `--on-depth-primary`; tag border → `--on-depth-secondary`. |

**Text links** (`Text Link`, `76:1573`). Three types, each with default, hover and focus states:

| Type | Used for | Default | Hover |
|---|---|---|---|
| Nav, paper (`76:1533`) | Header links on paper | `--ink-primary`, no underline | 1px underline, same colour |
| Nav, depth (`76:1541`) | Header links on depth | `--on-depth-primary`, no underline | 1px underline, same colour |
| Footer, depth (`76:1549`) | Footer link columns | `--on-depth-secondary`, no underline | Text `--on-depth-primary` with a 1px underline |
| Inline, paper (`76:1557`) | `browse your device`, `See what's supported ↓`, other links inside text on paper | `--ink-primary` with a 1px `--ink-muted` underline | Underline thickens to 2px and turns `--ink-primary` |
| Inline, depth (`76:1565`) | `Not what you meant? Start again with more context.` and other inline links on depth | `--on-depth-primary` with a 1px `--on-depth-muted` underline | Underline thickens to 2px and turns `--on-depth-primary` |

Use `text-decoration-thickness` and `text-decoration-color` for the underline changes; neither shifts the layout. Focus does not change the text or underline. It only adds the focus ring below.

**[OPEN]** The Text Link component sets every type in Geist **Medium** 14/20. On the homepage frames, footer links and the inline links in the composer are Geist **Regular** (`body/s`). Design should confirm whether the component's weight is intended, or whether footer and inline links stay Regular. Until then, follow the homepage frames (Regular for footer and inline, Medium for nav).

Still not designed. **[PROPOSED]** defaults:

| Element | Hover |
|---|---|
| Mobile menu links (`display/m`, with arrows) | Same as the ghost button: the arrow moves 4px right. No underline. |
| `BACK TO TOP ↑` | Same as a ghost button: underline, and the icon moves 2px up |

Hover transition: 120ms ease-out on `background-color`, `border-color`, `color`, `text-decoration-color` and the ghost icon's `transform` **[PROPOSED]**. Animate the ghost icon with `transform: translateX(4px)`, not by changing the gap, so the layout doesn't shift.

**Focus** (button `Focus` variants `76:1575`–`76:1630`, `Hover + focus` variants `76:1635`–`76:1690`, Text Link focus variants). Use `:focus-visible`. The focus style is a **double ring**, the same on paper and depth and for every button style and text link:

- a 2px gap outside the element's edge,
- then a 1px `--ink-primary` ring (corner radius 5px),
- then a 2px `--signal-base` ring (corner radius 7px).

So the lime ring sits 3–5px outside the element. For the **secondary button**, Figma places both rings 1px further out (ink at 3–4px, lime at 4–6px) to clear its 1px border.

Focus doesn't change the element's own fill, border or text. **Hover + focus** is simply the hover style with the same double ring. The ink ring separates the lime ring from a lime hovered primary button, so the lime-on-lime problem is solved in the design.

Implementation **[PROPOSED]**: `outline: 2px solid var(--signal-base); outline-offset: 3px;` for the lime ring, plus a `::after` pseudo-element for the ink ring (`inset: -3px; border: 1px solid var(--ink-primary); border-radius: 5px; pointer-events: none`). Use offsets 4px and −4px for the secondary button. Don't build the ink ring with a `box-shadow` spread: that would fill the 2px gap with ink.

Text fields keep their own focus style from the component description: ink border plus a 3px `--signal-base` ring. They have no double-ring variant **[OPEN]**: confirm that's intended.

### 5.2 Status panel (`20:3932`, in place in the hero: `49:33178`)

After a successful `POST /api/v1/generations`, the composer card is replaced in place by the Status panel, which has the same card treatment. Put the generation ID in the URL (for example `/?generation=gen_…`) **[PROPOSED]** so that the copy `You can refresh this page. Your request will keep its place.` is true. On load, if the parameter is present, render the Status panel and resume polling.

Header block: `VISUALIZATION REQUEST` (`label/m`), source thumbnail, filename (or the concept text), `Instruction: "…"`, and the renderer tag (`AUTOMATIC`, `2D` or `3D`) on the right. Then a list of six steps, each a row: `[0N]`, a status icon, then the label.

1. `Upload received`
2. `Understanding your input`
3. `Planning the visualization`
4. `Building the model`
5. `Checking the result`
6. `Preparing the interactive scene`

Step icons: done ✓ (ink); current is a spinner, with the label in `ui/label` and a small signal dot at the right edge of the row; pending is a hollow dot, with the label in `--ink-muted`.

| State | Trigger | Display |
|---|---|---|
| In progress | status `queued` or `processing` | Steps as above. Below them, a description of the current step (for example `Building the model: assembling the parts and how they move together…`). Then `← BACK TO INPUT` (ghost) and `You can refresh this page. Your request will keep its place.` |
| Taking longer than usual | Elapsed time over a threshold **[OPEN — PROPOSED 30 s]** | Same as in progress, plus a warning notice: `This is taking longer than usual. We're still working on it.` |
| Ready | status `completed` | All six steps done. `OPEN VISUALIZATION` (primary) links to `/visualizations/{id}`. `← BACK TO INPUT`. Move focus to the Open button. |
| Unsupported / ambiguous | status `failed` with category `unsupported` | Warning notice: `We couldn't confidently create a visualization for this input yet. Try adding more context or choosing a supported topic.` Then `STOPPED AT [02] UNDERSTANDING YOUR INPUT` (the actual stage). Buttons: `ADD CONTEXT` (secondary; returns to the composer with the input kept and focus on the instruction field) and `SEE SUPPORTED TOPICS ↓` (ghost; scrolls to `#concepts`). |
| Failed (retryable) | status `failed`, any other category | Red error: `Something went wrong while building this visualization. You can try again. Your input is still here.` Then `STOPPED AT [04] BUILDING THE MODEL` (the actual stage). Buttons: `TRY AGAIN` (primary; re-submits the same input) and `← BACK TO INPUT`. |

`← BACK TO INPUT` restores the composer with all the previous input kept. It doesn't cancel the backend job **[PROPOSED]**.

**Backend contract this requires (PRD §11.10, §20.6):** `GET /api/v1/generations/{id}` must return `status`, the current `stage` (one of the six steps above), a `failure_category` (`unsupported` vs other), and the stage the job stopped at. Map backend stage IDs to the six UI labels in one place. Poll about every 2 seconds, back off on long runs, and stop at `completed` or `failed` (PRD §20.6).

### 5.3 Viewer depiction (§03)

The §03 product frame is a **depiction** of the viewer, labelled with letter markers A–F that match the legend below it.

**[OPEN] — decide before building: static or live?** **[PROPOSED]** Build it as a static, non-interactive composition (the engine render exported as an image, plus HTML labels, controls drawn as inert UI with `aria-hidden` and `tabindex=-1`). Mark the whole frame as a figure with a text alternative. Reasons:
- the real viewer is built separately (PRD §6.3);
- a live Three.js scene on the homepage costs a lot of load time for a marketing section;
- inert controls that look clickable confuse users less if they're plainly part of a figure.

If it is built live later, it should reuse the real viewer components.

Content to reproduce (desktop):
- **Top bar (56px):** `← BACK`, `Two-stroke engine`, `MECHANICS` outline tag, `3D` signal tag; `LABELS` toggle (on) on the right.
- **Canvas (920 × 624):** engine render on the grid floor, with leader labels. Left: SPARK PLUG, CYLINDER (CUT AWAY), PISTON (selected, signal), TRANSFER PASSAGE, INTAKE · REED VALVE, COUNTERWEIGHT. Right: COMBUSTION CHAMBER, EXHAUST PORT, CONNECTING ROD, MAIN JOURNAL. Camera controls bottom-left (ROTATE, ZOOM, PAN, RESET VIEW). Limitations warning bottom-right: `Illustrative model. Simplified gas flow and timing. Not a full physical simulation.`
- **Learning panel (376px):**
  - `STAGE 2 OF 4` with pagination dots, the title `Ignition and power stroke`, the explanation, and `← PREVIOUS` / `NEXT →`.
  - `SELECTED` / `Piston` with its description, then a property table: TYPE Moving part, MOTION Up and down, CONNECTED TO Connecting rod.
- **Playback bar (64px):** pause, reset, `1×` speed, and a four-stage track: 1 UPSTROKE, 2 POWER (current, signal), 3 EXHAUST, 4 TRANSFER.
- **Legend (six columns):**
  - A ORBIT · ZOOM · PAN
  - B SELECT A PART
  - C STEP THROUGH STAGES
  - D PLAY · PAUSE · SPEED
  - E LABELS
  - F WHAT'S SIMPLIFIED

  Mobile copy differs: A says `Pinch to zoom in`, B says `Tap any part`.

On mobile (`19:2087`), the frame stacks:
1. top bar
2. canvas
3. icon-only camera controls
4. the limitation notice
5. the playback bar
6. the learning panel, as a bottom-sheet-style card with a grab handle

The legend becomes a vertical list with hairline dividers.

### 5.4 Supported concepts (§04)

- **Single-open accordion** with three items: Two-stroke engine (3D), Electric field around charges (2D), Simple pendulum (2D).
- The **concept stage** on the right shows the figure and concept card for the expanded item. The design shows electric field. Engine and pendulum stages are not designed **[OPEN]**: the design needs to supply `FIG. 04` art and concept-card content for those two.
- Default expanded item: **[OPEN]**. The design shows the second item, electric field, expanded. **[PROPOSED]** Match the design: electric field expanded by default.
- **Mobile:** the concept stage moves inside the expanded item, below `TRY THIS EXAMPLE`. The concept card overlaps the bottom of the figure.
- Below the accordion: `Your own diagrams of these concepts work too. A different drawing of a pendulum maps to the same model.`

### 5.5 Navigation targets

| Trigger | Action |
|---|---|
| Header `How it works` | Smooth-scroll to `#how-it-works` (§02) |
| Header `Concepts` | Scroll to `#concepts` (§04) |
| Header `Limits & privacy` | Scroll to `#limits` (§05) |
| Header `TRY IT ↓` / mobile menu `TRY IT ↓` | Scroll to the composer and focus the first control (the mode switch). The mobile menu closes first. |
| CTA `UPLOAD A DIAGRAM ↑` | Scroll to the composer, set image mode, and focus the dropzone |
| CTA `TRY AN EXAMPLE ↑` | Scroll to the composer and focus the first example chip |
| Accordion `TRY THIS EXAMPLE →` | Fill the composer with that concept (as the chip does), scroll up to it, and don't submit |
| Footer `BACK TO TOP ↑` | Scroll to the top and focus the skip-link target |

Offset anchor scrolling by the sticky header height: `scroll-margin-top: 72px` on desktop, 60px on mobile.

---

## 6. Responsive behaviour (by section)

| Section | Desktop (≥ 1024) | Mobile (< 768) |
|---|---|---|
| Header | 72px, inline nav and `TRY IT` | 60px, `MENU` opens a full-screen sheet |
| 01 Hero | Two columns: intro and specimen figure (526) \| composer (746); 1px divider | Stacked: eyebrow, H1 (`display/xl-mobile`), intro (`body/l-mobile`), notice, composer. **The specimen figure (FIG. 01) is not shown on mobile.** |
| 02 How it works | Heading row, a four-panel transformation strip (4 × 324 × 480), four step blocks; pinned scroll on desktop (§7) | Stacked figure-and-step pairs (figure panel 350 × 260, then the step text). Steps 03–04 sit on a depth background (`17:1657`). No pinning. |
| 03 Viewer | 1296-wide product frame, six-column legend | Stacked frame (see §5.3), vertical legend |
| 04 Concepts | Accordion (526) \| concept stage (746 × 640) | Accordion only; the stage sits inside the expanded item |
| 05 Limits | Annotated specimen: a 540px board in the centre with four callouts (A, C on the left; B, D on the right) and leader lines | `FIG. 05` caption, then the board with the callouts stacked between its parts (`59:45411`) |
| 06 CTA | Centred, 160px padding, brand curve 1100 × 380 behind | Left-aligned, stacked full-width buttons, brand curve 660 wide |
| Footer | Brand + 2 link columns; three-part bottom bar | Stacked |

Example chips on mobile: the design shows the chip row overflowing and clipped (`Electric field arour…`). **[PROPOSED]** Let the row wrap (`flex-wrap`, as on desktop). The clipping looks unintentional. If design intended a horizontal scroller, it needs an affordance and scroll snapping instead **[OPEN]**.

---

## 7. Animation / motion

No Figma layer carries keyframe data (`hasMotion` = 0). The only motion spec is the four "How it works" keyframe frames, plus the notes in the composer and status states. Durations and easing below are **[PROPOSED]**.

| Element | Trigger | Animation | Duration | Easing |
|---|---|---|---|---|
| How it works (desktop) | Scroll | The section **pins** for about one viewport of scroll per step (four steps). The left column shows the current step (`[0N] LABEL`, title in `display/l`, text). The right stage (720 × 560, corner ticks) cross-fades between figures 02a→02d. Below it, a four-segment progress bar (`[01]`–`[04]`) fills the current segment with ink. | Cross-fade 400ms | `cubic-bezier(0.2, 0, 0, 1)` |
| Step progress rule | Scroll position | The current segment's fill grows with scroll progress through the step | Scroll-linked | linear |
| Accordion | Click | Height expands and collapses; the chevron rotates 180°; the signal bar appears; the concept stage cross-fades | 240ms (height), 200ms (fade) | `cubic-bezier(0.2, 0, 0, 1)` |
| Composer ↔ status panel | Submit / back | Cross-fade in place. Keep the card height stable to avoid layout jumps. | 200ms | ease-out |
| Status step | Stage change | Spinner rotates continuously; the ✓ appears with a 150ms fade | 150ms | ease-out |
| Dropzone drag-over | `dragenter` | Border and fill change | 120ms | ease-out |
| Mobile menu | Open/close | Sheet fades in, links stagger 30ms | 200ms | ease-out |
| Smooth scroll | Anchor clicks | `scroll-behavior: smooth` | browser default | — |

**Reduced motion (required):** under `prefers-reduced-motion: reduce`:
- §02 doesn't pin. It renders as the static four-panel strip with the step blocks (the desktop `14:278`/`14:790` layout).
- All cross-fades become instant.
- Smooth scrolling is off.
- The spinner still rotates, because it signals ongoing activity, but slower.

**Recommended pinning approach:** CSS `position: sticky` with an `IntersectionObserver` or scroll-progress hook. Don't add a scroll-animation library unless sticky plus a scroll observer turns out not to be enough.

---

## 8. Accessibility

- **Landmarks:** `<header>` with `<nav aria-label="Primary">`, `<main id="main">`, `<footer>`. Add a "Skip to main content" link as the first focusable element.
- **Headings:** one `<h1>` (the hero headline). Each section title (§02–§06) is an `<h2>`. Step, principle and concept-card titles are `<h3>`. The `§0N` eyebrows are not headings. Render them as `<p>`, with the mono `§0N` part `aria-hidden` if it reads poorly.
- **Focus order** follows visual order. In the hero on desktop: introduction (no interactive elements) → composer (mode → dropzone/textarea → instruction → renderer → Generate → coverage link → example chips). Fix the DOM order so the examples come after Generate, as shown.
- **Segmented controls:** `role="radiogroup"` with `aria-label` (`Input type`, `Show it as`). Each segment is `role="radio"` with `aria-checked`. Arrow keys move the selection (roving tabindex). Alternatively, use native radio inputs styled as segments.
- **Dropzone:**
  - Use a real `<input type="file" accept="image/jpeg,image/png,image/webp">`, visually hidden but focusable through the labelled zone. Enter or Space opens the picker.
  - Drag and drop is an enhancement. Never make it the only way to upload.
  - Announce selection and errors in an `aria-live="polite"` region (for example "engine-diagram.png selected, 1.2 MB").
  - Error text is linked to the control with `aria-describedby` and sets `aria-invalid`.
- **Form errors:** the `Add an image or describe a concept to continue.` message uses `role="alert"`, and focus moves to the first missing control.
- **Submitting:** the Generate button gets `aria-busy="true"` while loading. The form is `disabled`, not just visually dimmed.
- **Status panel:**
  - Wrap it in a region with `aria-live="polite"` and `aria-label="Generation status"`. Announce stage changes once per stage, not every poll.
  - The step list is an `<ol>`. Each step's state goes in visually hidden text ("completed", "in progress", "not started"). Icons are `aria-hidden`.
  - On `completed`, move focus to `OPEN VISUALIZATION`. On failure, move focus to the message.
- **Accordion:** each title row is a `<button aria-expanded aria-controls>` inside an `<h3>`. The panel is a `region` labelled by the button. Enter or Space toggles it.
- **Mobile menu:**
  - The `MENU` button has `aria-expanded` and `aria-controls`.
  - When open, the sheet is a `dialog` (`aria-modal="true"`) with focus trapped inside. Esc closes it, and focus returns to `MENU`.
  - Background scrolling is locked while the menu is open.
- **Viewer depiction (§03):** if static, mark it as a `<figure>` with a `<figcaption>`, give the image a full alt text describing what the viewer shows, and make the inert controls `aria-hidden`. The A–F markers are decorative; the legend carries the meaning.
- **Illustrations and figures:** decorative line art (rails, corner ticks, brand curve, grid floor) gets `aria-hidden`. Content figures (FIG. 01 engine cross-section, FIG. 04 dipole) get descriptive alt text. The FIG. captions can be `<figcaption>`s.
- **Colour:** meaning is never carried by colour alone. Warnings and errors always have an icon and text, and the selected chip has a ✓.
- **Contrast checks to run [OPEN]:**
  - `--ink-muted` `#6f6d66` on `--paper-sunken` `#ecebe7` (helper text inside the dropzone)
  - `--on-depth-muted` `#85827b` on `--depth-base` (collapsed accordion titles, mono labels)
  - Both look close to the 4.5:1 limit for small text.
  - The focus style pairs the lime ring with a 1px ink ring (§5.1), so focus stays visible on paper, where lime on near-white alone would fail the 3:1 non-text contrast requirement. On depth, the lime ring carries the contrast; the ink ring is nearly invisible there, which is fine.
- **Touch targets:** at least 44 × 44px on mobile. The example chips (36px tall) and the labels toggle need padding to reach 44px.
- **Mono uppercase labels** are rendered with CSS `text-transform: uppercase` on sentence-case source text, so screen readers don't spell them out. Exception: `§` codes and `[01]` indices.

---

## 9. Assets

| Asset | Source | Notes |
|---|---|---|
| Wordmark (ink, paper) | `references/icons/z-axis-logo-lowercase-{black,white}.svg` | Already in the repo. Copy to `public/brand/`. |
| Favicon, app icons | `references/icons/z-axis-favicon.*`, `z-axis-app-icon-{light,dark}.*` | Wire into `app/icon.svg` and `app/apple-icon.png` (Next.js metadata files). |
| FIG. 01 engine cross-section | Figma `6:118` (Illustration/Engine Section) | Export as a single SVG. **Needs mechanical review** (Figma note): piston-ported two-stroke at 60° ATDC. |
| §02 figure panels 02a–02d | `14:279`–`14:282` | 02a: line art plus detection boxes and chips. 02b/02c: character-field illustrations. 02d: engine 3D render plus grid and axis gizmo. Export each panel's art as SVG or PNG (the 3D render as a 2× PNG/WebP). Keep the chips as HTML text. |
| Engine 3D render | `28:12466` (Illustration/Engine 3D) | Used in 02d and §03. Export as a 2× WebP, under about 200 KB. The study frame `28:12467` is marked "(review)", so confirm the final render. |
| Grid floor, axis gizmo | `14:375`, `14:781` | SVG |
| FIG. 04 electric dipole | `16:1428` | SVG (field lines, arrows, charges). The labels (`+q`, `−q`, caption) stay as HTML. |
| Brand curve | `6:534` | SVG, 1px stroke `--paper-line-strong` (verify). The only illustrative use of the mark. |
| Corner ticks | `4:129` | SVG, or CSS pseudo-elements (four 8px L-shapes). CSS is preferable because it resizes freely. |
| Custom icons | `orbit`, `pan`, `reset-view` (in `16:1213`) | Export as SVG. Use Lucide for the rest. |

Download assets with the Figma MCP during implementation. Its asset URLs expire after 7 days, so never reference them at runtime. Optimise the SVGs with SVGO, and keep each asset's original `width`/`height` attributes.

---

## 10. Content specifications and edge cases

- **Copy source of truth:** the strings in this spec and in Figma. Keep homepage copy in a single `content` module **[PROPOSED]**, so that PRD §14 copy changes touch one file.
- **Upload limit copy:** `JPG · PNG · WEBP — UP TO 10 MB` must be generated from the same config value the server enforces (PRD §20.4). Don't hardcode it.
- **Filename display:** truncate long filenames in the middle (`engine-diagr…gram.png`) to one line, and show the full name in `title`.
- **Instruction text:** max 500 characters **[PROPOSED]**. Show a counter from 400 characters on.
- **Concept text (text mode):** max 200 characters **[PROPOSED]**, single concept (the helper says `Keep it to one concept.`). Validate on the server with Zod as well.
- **Long headlines / translation:** layouts must tolerate +30% text length. Headings wrap and never truncate. Mono labels can wrap on mobile but not inside tags or chips (tags and chips use `whitespace-nowrap`; the chip row wraps).
- **Status panel with a text input:** the thumbnail is replaced by a text glyph or a blank box **[OPEN]**: not designed. **[PROPOSED]** Hide the thumbnail and show the concept text in quotes where the filename would go.
- **Slow connections:**
  - Show upload progress for large images. The Generate button label becomes `UPLOADING… 42%` during the R2 PUT. **[OPEN]** Not designed.
  - Fonts use `display: swap` through `next/font`.
  - Below-the-fold illustrations are lazy-loaded.
- **Signed upload URL expired (10 min)** before submit: request a fresh one silently and retry once. If that fails, show the failed-retry error.
- **Polling network errors:** keep the last known state and retry with backoff. Don't switch to Failed on a single network error. Show `Reconnecting…` after 3 consecutive failures **[PROPOSED]**.
- **Missing data:** if the generation ID in the URL is unknown or expired, show the composer with an info notice: `We couldn't find that request. Start a new one below.` **[PROPOSED]**
- **JavaScript disabled:** the page content renders (server components), and the composer shows a notice that JavaScript is required to generate.

---

## 11. Implementation notes for Next.js

- `app/page.tsx` is a **Server Component**. Only the composer, status panel, mobile menu, accordion, sticky-header surface switching and the §02 scroll sequence are client components (`"use client"`). Keep the client boundary as small as possible (Vercel React Best Practices).
- Detect the header surface with an `IntersectionObserver` on sections that have `data-surface="paper|depth"`. Don't use scroll listeners.
- Composer and status panel: one client component with a state machine: `idle → validating → uploading → submitting → polling(stage) → completed | unsupported | failed`. Validate requests with the shared Zod schemas (PRD §11.8).
- Use `next/image` for raster illustrations. Inline the critical SVG (wordmark). Use `<img>` for the large decorative SVGs.
- No Three.js on the homepage (see §5.3).

---

## 12. Open questions (summary)

| # | Question | Owner |
|---|---|---|
| 1 | §03 viewer depiction: static figure (recommended) or live viewer? | Product / design |
| 2 | Remaining hover/focus gaps: mobile menu links and `BACK TO TOP` hover; Text Link weight (Medium vs the Regular used on the homepage frames); text-field focus vs the button double ring | Design |
| 3 | Tablet range 768–1279: confirm the proposed breakpoint behaviour; review §02 and §05 at 1024 | Design |
| 4 | Error-red token (`--feedback-error`) and charge-colour tokens | Design |
| 5 | Too-large-file error, the 2D helper copy, upload progress, and the text-input thumbnail in the status panel | Design / content |
| 6 | "Taking longer than usual" threshold (proposed 30 s) | Product / engineering |
| 7 | Engine and pendulum concept-stage art and card content for §04; default expanded accordion item | Design |
| 8 | Mobile example chips: wrap (proposed) or horizontal scroller | Design |
| 9 | Destinations for the footer `Privacy & uploads` and `Terms` links | Product |
| 10 | Mechanical review of the engine illustration; confirm the final 3D render (`28:12467` is marked review) | Scientific reviewer (PRD §18 decision 6) |
| 11 | Contrast checks: muted text on sunken/depth surfaces; signal focus ring on paper | Design / engineering |
| 12 | Concept-card counts are placeholders until templates are defined | Engineering (templates) |
