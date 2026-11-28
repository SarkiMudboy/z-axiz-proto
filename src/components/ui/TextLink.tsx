import type { AnchorHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { Surface } from "./Button";

type TextLinkType = "nav" | "footer" | "inline";

const styles: Record<TextLinkType, Record<Surface, string>> = {
  nav: {
    paper: "type-ui-label text-ink-primary hover:underline",
    depth: "type-ui-label text-on-depth-primary hover:underline",
  },
  footer: {
    paper: "type-ui-label text-ink-secondary hover:text-ink-primary hover:underline",
    depth:
      "type-ui-label text-on-depth-secondary hover:text-on-depth-primary hover:underline",
  },
  inline: {
    paper:
      "text-ink-primary underline decoration-ink-muted hover:decoration-ink-primary hover:decoration-2",
    depth:
      "text-on-depth-primary underline decoration-on-depth-muted hover:decoration-on-depth-primary hover:decoration-2",
  },
};

/**
 * Text Link (Figma 76:1573): nav, footer and inline links with
 * default / hover / focus states.
 */
export function TextLink({
  kind = "inline",
  surface = "paper",
  className,
  children,
  ...rest
}: {
  kind?: TextLinkType;
  surface?: Surface;
  className?: string;
  children: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children">) {
  return (
    <a
      {...rest}
      className={cn(
        "focus-ring rounded-xs decoration-1 underline-offset-[3px] transition-[color,text-decoration-color] duration-120 ease-out [text-decoration-skip-ink:auto]",
        styles[kind][surface],
        className,
      )}
    >
      {children}
    </a>
  );
}
