import { forwardRef, type DragEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ACCEPTED_IMAGE_TYPES, UPLOAD_LIMITS_LABEL } from "@/lib/config/uploads";
import { cn } from "@/lib/utils/cn";

export type SelectedImage = {
  file: File;
  previewUrl: string;
  sizeLabel: string;
  dimensions?: string;
};

type DropzoneProps = {
  inputId: string;
  image: SelectedImage | null;
  error: string | null;
  dragOver: boolean;
  disabled?: boolean;
  onFiles: (files: FileList | null) => void;
  onDragState: (over: boolean) => void;
  onRemove: () => void;
};

/**
 * Dropzone (Figma 11:185). Empty (dashed) → Hover → Drag-over (solid ink) →
 * Selected (contain-fit preview; Replace / Remove) | Error. Below `lg` the
 * Touch variant (11:170) shows a primary "Choose an image" button instead of
 * drag-and-drop copy. One visually hidden file input serves both variants.
 */
export const Dropzone = forwardRef<HTMLInputElement, DropzoneProps>(function Dropzone(
  { inputId, image, error, dragOver, disabled, onFiles, onDragState, onRemove },
  inputRef,
) {
  const errorId = `${inputId}-error`;

  const onDragOver = (e: DragEvent) => {
    if (disabled || !e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!dragOver) onDragState(true);
  };
  const onDragLeave = (e: DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    onDragState(false);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    onDragState(false);
    if (!disabled) onFiles(e.dataTransfer.files);
  };

  const fileInput = (
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      name="image"
      accept={ACCEPTED_IMAGE_TYPES.join(",")}
      disabled={disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      onChange={(e) => {
        onFiles(e.target.files);
        // Allow choosing the same file again after removing it.
        e.target.value = "";
      }}
      className="sr-only"
    />
  );

  if (image) {
    return (
      <div className="flex items-center gap-4 rounded-xs border border-paper-line-strong bg-paper-raised p-4 lg:h-58 lg:gap-6 lg:p-6">
        {fileInput}
        <div className="flex h-28 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xs border border-paper-line bg-paper-base sm:h-40 sm:w-44 lg:h-46 lg:w-50">
          {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
          <img
            src={image.previewUrl}
            alt={`Preview of ${image.file.name}`}
            className="max-h-full max-w-full object-contain"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <p className="type-ui-title w-full truncate text-ink-primary" title={image.file.name}>
            {image.file.name}
          </p>
          <p className="type-label-m text-ink-muted">
            {image.sizeLabel}
            {image.dimensions && ` · ${image.dimensions}`}
          </p>
          <p className="type-body-s flex items-center gap-1.5 text-ink-secondary">
            <Icon name="check" size={14} />
            Ready to generate
          </p>
          <div className="flex flex-wrap gap-x-4">
            <label
              htmlFor={inputId}
              className="group focus-ring type-label-button inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-xs px-1 text-ink-primary"
            >
              <span className="decoration-1 underline-offset-[3px] group-hover:underline">Replace</span>
              <Icon name="upload" />
            </label>
            <Button variant="ghost" icon="x" onClick={onRemove} disabled={disabled}>
              Remove
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <label
      htmlFor={inputId}
      onDragEnter={onDragOver}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        "group focus-ring-within flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xs p-6 text-center transition-colors duration-120 ease-out",
        "h-44 lg:h-58",
        dragOver
          ? "border-[1.5px] border-solid border-ink-primary bg-paper-grid"
          : error
            ? "border-[1.5px] border-solid border-feedback-error bg-paper-sunken"
            : "border border-dashed border-paper-line-strong bg-paper-sunken lg:hover:border-ink-muted",
        error && "h-auto min-h-44 lg:min-h-58",
      )}
    >
      {fileInput}
      <Icon name="upload" size={24} className="text-ink-primary" />

      {dragOver ? (
        <p className="type-ui-title text-ink-primary">Release to upload</p>
      ) : (
        <>
          {/* Desktop: drag-and-drop copy */}
          <p className="type-body-m hidden text-ink-primary lg:block">
            Drop a textbook image here, or{" "}
            <span className="font-medium underline decoration-ink-muted decoration-1 underline-offset-[3px] group-hover:decoration-ink-primary">
              browse your device
            </span>
            .
          </p>
          <p className="type-body-s hidden text-ink-muted lg:block">
            You can also describe a topic without uploading an image.
          </p>
          {/* Touch: primary "Choose an image" button (visual only; the label opens the picker) */}
          <span
            aria-hidden="true"
            className="type-label-button flex h-13 w-full shrink-0 items-center justify-center rounded-xs bg-ink-primary px-6 text-on-depth-primary lg:hidden"
          >
            Choose an image
          </span>
          <p className="type-body-s text-ink-muted lg:hidden">Or describe a topic instead.</p>
          <span className="sr-only lg:hidden">Choose an image to upload.</span>
        </>
      )}

      <p className="type-label-m text-ink-muted">{UPLOAD_LIMITS_LABEL}</p>

      {error && !dragOver && (
        <p id={errorId} role="alert" className="type-body-s flex items-start gap-2 text-left text-feedback-error">
          <Icon name="x-circle" />
          {error}
        </p>
      )}
    </label>
  );
});
