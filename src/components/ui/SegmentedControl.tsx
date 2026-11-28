import { cn } from "@/lib/utils/cn";

type Option<T extends string> = { value: T; label: string };

/**
 * Segmented Control (Figma 5:97 / Segment 5:84). Native radio inputs, so
 * arrow keys move the selection. Selected = ink fill; unselected hover =
 * raised paper (72:1564).
 */
export function SegmentedControl<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  disabled,
  className,
}: {
  name: string;
  legend: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <fieldset disabled={disabled} className={cn("min-w-0", className)}>
      <legend className="sr-only">{legend}</legend>
      <div className="flex gap-0.5 rounded-xs bg-paper-sunken p-0.5">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                "focus-ring-within type-ui-label flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-xs px-3 lg:px-4 text-center whitespace-nowrap transition-colors duration-120 ease-out",
                selected
                  ? "bg-ink-primary text-on-depth-primary"
                  : "text-ink-secondary hover:bg-paper-raised hover:text-ink-primary",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span className="truncate">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
