"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type SubmitEvent,
} from "react";
import { Button } from "@/components/ui/Button";
import { CornerTicks } from "@/components/ui/CornerTicks";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { TextField } from "@/components/ui/TextField";
import { TextLink } from "@/components/ui/TextLink";
import { startGeneration } from "@/features/generations/client";
import { ACCEPTED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/config/uploads";
import { cn } from "@/lib/utils/cn";
import {
  CONCEPTS,
  COMPOSER_PREFILL_EVENT,
  type ComposerPrefillDetail,
  type ConceptId,
  type RendererChoice,
} from "../concepts";
import { Dropzone, type SelectedImage } from "./Dropzone";
import { StatusPanel, type RequestSummary } from "./StatusPanel";

type Mode = "image" | "text";

const MODE_OPTIONS = [
  { value: "image", label: "Upload an image" },
  { value: "text", label: "Describe a concept" },
] as const;

const RENDERER_OPTIONS = [
  { value: "auto", label: "Automatic" },
  { value: "2d", label: "2D" },
  { value: "3d", label: "3D" },
] as const;

const RENDERER_HELP: Record<RendererChoice, string> = {
  auto: "We'll recommend 2D or 3D for this concept.",
  "2d": "If 2D doesn't suit this concept, we'll explain why.",
  "3d": "If 3D doesn't suit this concept, we'll explain why.",
};

const MAX_CONCEPT_LENGTH = 200;
const MAX_INSTRUCTION_LENGTH = 500;

const noopSubscribe = () => () => {};
const readGenerationParam = () => new URL(window.location.href).searchParams.get("generation");
const readNothing = () => null;

function readStoredSummary(id: string): RequestSummary {
  try {
    const stored = sessionStorage.getItem(`zaxis:generation:${id}`);
    if (stored) return JSON.parse(stored) as RequestSummary;
  } catch {
    // Unreadable storage: fall back to a generic summary.
  }
  return { title: "Your request", instruction: "", renderer: "auto" };
}

function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * The hero input (Figma Composer 11:883) and, after submitting, the Status
 * Panel (11:1430) in its place. Client component: owns all form state.
 */
export function ComposerPanel() {
  const ids = useId();
  const fileInputId = `${ids}-file`;

  const [mode, setMode] = useState<Mode>("image");
  const [image, setImage] = useState<SelectedImage | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [concept, setConcept] = useState("");
  const [instruction, setInstruction] = useState("");
  const [renderer, setRenderer] = useState<RendererChoice>("auto");
  const [example, setExample] = useState<ConceptId | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [generation, setGeneration] = useState<{ id: string; summary: RequestSummary } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const conceptRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const instructionRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);

  // Resume a request after a refresh (?generation=…). Read from the URL as an
  // external store: null on the server, the real value on the client.
  const resumeId = useSyncExternalStore(noopSubscribe, readGenerationParam, readNothing);
  const [resumeDismissed, setResumeDismissed] = useState(false);
  const resumed = useMemo(
    () => (resumeId ? { id: resumeId, summary: readStoredSummary(resumeId) } : null),
    [resumeId],
  );
  const activeGeneration = generation ?? (resumeDismissed ? null : resumed);
  const clearGeneration = useCallback(() => {
    setGeneration(null);
    setResumeDismissed(true);
  }, []);

  // Revoke object URLs we no longer show.
  useEffect(() => {
    const url = image?.previewUrl;
    return () => {
      if (url && generation?.summary.thumbnailUrl !== url) URL.revokeObjectURL(url);
    };
  }, [image, generation]);

  const chooseExample = useCallback((id: ConceptId) => {
    const c = CONCEPTS.find((x) => x.id === id);
    if (!c) return;
    clearGeneration();
    setMode("text");
    setConcept(c.prompt);
    setRenderer(c.renderer);
    setExample(c.id);
    setFormError(null);
    requestAnimationFrame(() => conceptRef.current?.focus({ preventScroll: true }));
  }, [clearGeneration]);

  // Page-level CTAs (header "Try it", closing CTA, accordion "Try this
  // example") are plain anchors to #try. They carry data attributes that the
  // composer reacts to, so they work as links without JavaScript too.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-composer-action]");
      if (!el) return;
      const action = el.dataset.composerAction;
      requestAnimationFrame(() => {
        if (action === "upload") {
          clearGeneration();
          setMode("image");
          requestAnimationFrame(() => fileInputRef.current?.focus({ preventScroll: true }));
        } else if (action === "examples") {
          clearGeneration();
          requestAnimationFrame(() =>
            chipsRef.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true }),
          );
        } else {
          modeRef.current?.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true });
        }
      });
    };
    const onPrefill = (e: Event) => chooseExample((e as CustomEvent<ComposerPrefillDetail>).detail.conceptId);
    document.addEventListener("click", onClick);
    window.addEventListener(COMPOSER_PREFILL_EVENT, onPrefill);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener(COMPOSER_PREFILL_EVENT, onPrefill);
    };
  }, [chooseExample, clearGeneration]);

  const onFiles = useCallback((files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setFormError(null);
    if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      setImage(null);
      setImageError("This file type isn't supported. Upload a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setImage(null);
      setImageError(
        `This image is larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB. Choose a smaller file.`,
      );
      return;
    }
    setImageError(null);
    const previewUrl = URL.createObjectURL(file);
    const selected: SelectedImage = { file, previewUrl, sizeLabel: formatBytes(file.size) };
    setImage(selected);
    // Dimensions are for display only; the server re-validates (PRD §20.4).
    const probe = new window.Image();
    probe.onload = () =>
      setImage((cur) =>
        cur?.previewUrl === previewUrl
          ? { ...cur, dimensions: `${probe.naturalWidth}×${probe.naturalHeight}` }
          : cur,
      );
    probe.src = previewUrl;
  }, []);

  const removeImage = () => {
    setImage(null);
    setImageError(null);
    requestAnimationFrame(() => fileInputRef.current?.focus());
  };

  const onConceptChange = (value: string) => {
    setConcept(value);
    if (example && CONCEPTS.find((c) => c.id === example)?.prompt !== value) setExample(null);
  };

  const submit = async (e?: SubmitEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (submitting) return;

    const hasImage = mode === "image" && image;
    const text = concept.trim();
    if (!hasImage && !(mode === "text" && text)) {
      setFormError("Add an image or describe a concept to continue.");
      requestAnimationFrame(() =>
        (mode === "image" ? fileInputRef.current : conceptRef.current)?.focus(),
      );
      return;
    }

    setFormError(null);
    setSubmitting(true);
    const summary: RequestSummary = {
      title: hasImage ? image.file.name : text,
      instruction: instruction.trim(),
      renderer,
      thumbnailUrl: hasImage ? image.previewUrl : undefined,
    };
    try {
      const id = await startGeneration(
        hasImage
          ? { kind: "image", file: image.file, instruction: summary.instruction, renderer }
          : { kind: "text", text, instruction: summary.instruction, renderer },
      );
      const url = new URL(window.location.href);
      url.searchParams.set("generation", id);
      window.history.replaceState(null, "", url);
      try {
        const { thumbnailUrl: _omit, ...persisted } = summary;
        void _omit;
        sessionStorage.setItem(`zaxis:generation:${id}`, JSON.stringify(persisted));
      } catch {
        // Storage may be unavailable (private mode); resuming just shows less detail.
      }
      setGeneration({ id, summary });
    } catch {
      setFormError(
        "We couldn't start this visualization. Check your connection and try again. Your input is still here.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const backToInput = (focus?: "instruction") => {
    clearGeneration();
    const url = new URL(window.location.href);
    url.searchParams.delete("generation");
    window.history.replaceState(null, "", url);
    requestAnimationFrame(() => {
      if (focus === "instruction") instructionRef.current?.focus();
      else modeRef.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    });
  };

  return (
    <div
      className="relative rounded-m border border-paper-line-strong bg-paper-raised p-5 lg:p-8"
    >
      <CornerTicks />
      <div aria-live="polite" className="sr-only">
        {activeGeneration ? "Your visualization request has started." : ""}
      </div>

      {activeGeneration ? (
        <StatusPanel
          generationId={activeGeneration.id}
          summary={activeGeneration.summary}
          onBack={() => backToInput()}
          onRetry={() => {
            clearGeneration();
            void submit();
          }}
          onAddContext={() => backToInput("instruction")}
        />
      ) : (
        <form
          id="composer"
          aria-label="Create a visualization"
          noValidate
          onSubmit={submit}
          className="flex flex-col gap-6"
        >
          <div ref={modeRef} className={cn(submitting && "opacity-40")}>
            <SegmentedControl
              name="input-type"
              legend="Input type"
              options={MODE_OPTIONS}
              value={mode}
              onChange={(m) => {
                setMode(m);
                setFormError(null);
              }}
              disabled={submitting}
            />
          </div>

          <div className={cn(submitting && "opacity-40")}>
            {mode === "image" ? (
              <Dropzone
                ref={fileInputRef}
                inputId={fileInputId}
                image={image}
                error={imageError}
                dragOver={dragOver}
                disabled={submitting}
                onFiles={onFiles}
                onDragState={setDragOver}
                onRemove={removeImage}
              />
            ) : (
              <TextField
                ref={conceptRef}
                label="Concept or question"
                name="concept"
                multiline
                value={concept}
                onChange={onConceptChange}
                placeholder="e.g. Explain electromagnetic induction"
                helper="Keep it to one concept."
                maxLength={MAX_CONCEPT_LENGTH}
                disabled={submitting}
              />
            )}
          </div>

          <TextField
            ref={instructionRef}
            label="Add an instruction"
            name="instruction"
            optional
            value={instruction}
            onChange={setInstruction}
            placeholder={mode === "image" ? "e.g. Focus on how the piston moves" : "e.g. Create a 2D version"}
            maxLength={MAX_INSTRUCTION_LENGTH}
            disabled={submitting}
            className={cn(submitting && "opacity-40")}
          />

          <div className={cn("flex flex-col gap-2", submitting && "opacity-40")}>
            <p id={`${ids}-renderer`} className="type-ui-label text-ink-primary" aria-hidden="true">
              Show it as
            </p>
            <SegmentedControl
              name="renderer"
              legend="Show it as"
              options={RENDERER_OPTIONS}
              value={renderer}
              onChange={setRenderer}
              disabled={submitting}
            />
            <p className="type-body-s text-ink-muted">{RENDERER_HELP[renderer]}</p>
          </div>

          <div className="flex flex-col gap-3">
            {formError && (
              <Notice type="error" role="alert">
                {formError}
              </Notice>
            )}
            <Button type="submit" size="L" fullWidth icon="arrow-right" loading={submitting}>
              {submitting ? "Starting…" : "Generate visualization"}
            </Button>
            <Notice type="privacy">
              Your image is only used to build your visualization and is never made public.
            </Notice>
          </div>

          <hr className="border-paper-line" />

          <div className={cn("flex flex-col gap-3", submitting && "opacity-40")}>
            <div className="type-label-m flex items-start justify-between text-ink-muted">
              <p id={`${ids}-examples`}>Try a supported example</p>
              <p className="hidden lg:block">{CONCEPTS.length} concepts available</p>
            </div>
            <div
              ref={chipsRef}
              role="group"
              aria-labelledby={`${ids}-examples`}
              // Mobile: one scrollable row, clipped at the card edge as in
              // Figma 17:1489. Desktop: chips wrap.
              className="-mx-5 flex snap-x scroll-px-5 gap-2 -my-1 overflow-x-auto px-5 py-1 [scrollbar-width:none] lg:mx-0 lg:my-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:py-0 [&::-webkit-scrollbar]:hidden"
            >
              {CONCEPTS.map((c) => (
                <ExampleChip
                  key={c.id}
                  name={c.name}
                  renderer={c.renderer}
                  selected={example === c.id}
                  disabled={submitting}
                  onClick={() => chooseExample(c.id)}
                />
              ))}
            </div>
            <p className="type-body-s text-ink-muted">
              Coverage is limited while z-axis is a prototype.{" "}
              <TextLink kind="inline" href="#concepts">
                See what’s supported
              </TextLink>{" "}
              <span aria-hidden="true" className="text-ink-primary">
                ↓
              </span>
            </p>
          </div>
        </form>
      )}
    </div>
  );
}

/** Example Chip (Figma 5:159): fills the composer, never submits. */
function ExampleChip({
  name,
  renderer,
  selected,
  disabled,
  onClick,
}: {
  name: string;
  renderer: "2d" | "3d";
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "group focus-ring focus-ring-bordered flex h-9 shrink-0 snap-start items-center gap-2 rounded-xs px-3 whitespace-nowrap transition-colors duration-120 ease-out",
        // Extend the hit area to 44px without changing the 36px chip.
        "before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']",
        selected
          ? "border-[1.5px] border-ink-primary bg-paper-raised"
          : "border border-paper-line-strong bg-paper-raised hover:border-ink-primary hover:bg-paper-base",
      )}
    >
      {selected && <Icon name="check" size={14} className="text-ink-primary" />}
      <span className="type-body-s text-ink-primary">{name}</span>
      <span
        className={cn(
          "type-label-m",
          selected ? "text-ink-muted" : "text-ink-muted group-hover:text-ink-secondary",
        )}
      >
        {renderer}
      </span>
    </button>
  );
}
