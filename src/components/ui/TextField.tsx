import { forwardRef, useId, type ChangeEvent } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  optional?: boolean;
  helper?: string;
  error?: string;
  multiline?: boolean;
  maxLength?: number;
  name?: string;
  disabled?: boolean;
  className?: string;
};

/**
 * Text Field (Figma 5:150). Hover: border → ink-muted. Focus: ink border plus
 * a 3px signal ring. Error: red border with icon and message.
 */
export const TextField = forwardRef<HTMLInputElement & HTMLTextAreaElement, TextFieldProps>(
  function TextField(
    {
      label,
      value,
      onChange,
      placeholder,
      optional = false,
      helper,
      error,
      multiline = false,
      maxLength,
      name,
      disabled,
      className,
    },
    ref,
  ) {
    const id = useId();
    const helperId = `${id}-helper`;
    const errorId = `${id}-error`;
    const describedBy = cn(helper && helperId, error && errorId) || undefined;

    const fieldClasses = cn(
      "type-body-m w-full rounded-xs border bg-paper-raised px-3.5 py-3 text-ink-primary placeholder:text-ink-muted transition-[border-color,box-shadow] duration-120 ease-out outline-none",
      "focus-visible:border-ink-primary focus-visible:shadow-[0_0_0_3px_var(--color-signal-base)]",
      error
        ? "border-feedback-error"
        : "border-paper-line-strong hover:border-ink-muted",
      multiline ? "h-24 resize-none" : "h-12",
    );

    const common = {
      id,
      name,
      value,
      placeholder,
      maxLength,
      disabled,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy,
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange(e.target.value),
      className: fieldClasses,
    };

    return (
      <div className={cn("flex flex-col gap-2", className)}>
        <label htmlFor={id} className="flex gap-1.5 text-sm leading-5">
          <span className="font-medium text-ink-primary">{label}</span>
          {optional && <span className="text-ink-muted">(optional)</span>}
        </label>
        {multiline ? <textarea ref={ref} rows={3} {...common} /> : <input ref={ref} type="text" {...common} />}
        {helper && (
          <p id={helperId} className="type-body-s text-ink-muted">
            {helper}
          </p>
        )}
        {error && (
          <p id={errorId} className="type-body-s flex items-start gap-2 text-feedback-error">
            <Icon name="x-circle" />
            {error}
          </p>
        )}
      </div>
    );
  },
);
