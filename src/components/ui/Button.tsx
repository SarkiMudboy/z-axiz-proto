import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type Surface = "paper" | "depth";

type CommonProps = {
  variant?: ButtonVariant;
  surface?: Surface;
  /** M = 44px, L = 52px (Figma Button 5:79). */
  size?: "M" | "L";
  /** Trailing icon (or leading, see `iconPosition`). */
  icon?: IconName;
  iconPosition?: "start" | "end";
  loading?: boolean;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
};

type ButtonAsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    href?: undefined;
  };

type ButtonAsLink = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children"> & {
    href: string;
  };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

const variantClasses: Record<ButtonVariant, Record<Surface, string>> = {
  primary: {
    paper:
      "bg-ink-primary text-on-depth-primary hover:bg-signal-base hover:text-signal-ink",
    depth:
      "bg-on-depth-primary text-ink-primary hover:bg-signal-base hover:text-signal-ink",
  },
  secondary: {
    paper:
      "border border-ink-primary text-ink-primary hover:bg-paper-sunken focus-ring-bordered",
    depth:
      "border border-on-depth-primary text-on-depth-primary hover:bg-depth-overlay focus-ring-bordered",
  },
  ghost: {
    paper: "text-ink-primary",
    depth: "text-on-depth-primary",
  },
};

/**
 * Button (Figma 5:79): mono uppercase label, primary / secondary / ghost on
 * paper or depth. Renders an `<a>` when `href` is given.
 */
export function Button(props: ButtonProps) {
  const {
    variant = "primary",
    surface = "paper",
    size = "M",
    icon,
    iconPosition = "end",
    loading = false,
    fullWidth = false,
    className,
    children,
    ...rest
  } = props;

  const isGhost = variant === "ghost";
  const classes = cn(
    "group focus-ring type-label-button inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-xs transition-colors duration-120 ease-out",
    size === "M" ? "h-11" : "h-13",
    isGhost ? "px-1" : size === "M" ? "px-5" : "px-6",
    variantClasses[variant][surface],
    fullWidth && "w-full",
    "disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none",
    className,
  );

  const label = (
    <span
      className={cn(
        isGhost &&
          "underline-offset-[3px] decoration-1 group-hover:underline",
      )}
    >
      {children}
    </span>
  );
  const iconEl = loading ? (
    <Icon name="loader" className="animate-spin" />
  ) : icon ? (
    <Icon
      name={icon}
      className={cn(
        "transition-transform duration-120 ease-out",
        isGhost && iconPosition === "end" && "group-hover:translate-x-1",
      )}
    />
  ) : null;

  // The spinner leads the label (Figma "Submitting" state).
  const content =
    iconPosition === "start" || loading ? (
      <>
        {iconEl}
        {label}
      </>
    ) : (
      <>
        {label}
        {iconEl}
      </>
    );

  if (rest.href !== undefined) {
    const anchorProps = rest as AnchorHTMLAttributes<HTMLAnchorElement>;
    return (
      <a {...anchorProps} className={classes}>
        {content}
      </a>
    );
  }

  const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      type="button"
      {...buttonProps}
      aria-busy={loading || undefined}
      aria-disabled={loading || buttonProps["aria-disabled"] || undefined}
      onClick={loading ? (e) => e.preventDefault() : buttonProps.onClick}
      className={classes}
    >
      {content}
    </button>
  );
}
