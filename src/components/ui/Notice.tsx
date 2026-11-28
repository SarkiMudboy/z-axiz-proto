import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { Surface } from "./Button";
import { Icon, type IconName } from "./Icon";

export type NoticeType = "info" | "privacy" | "warning" | "error";

const icons: Record<NoticeType, IconName> = {
  info: "info",
  privacy: "lock",
  warning: "alert-triangle",
  error: "x-circle",
};

const iconColor: Record<NoticeType, Record<Surface, string>> = {
  info: { paper: "text-ink-muted", depth: "text-on-depth-muted" },
  privacy: { paper: "text-ink-muted", depth: "text-on-depth-muted" },
  warning: { paper: "text-feedback-warning", depth: "text-feedback-warning-on-depth" },
  error: { paper: "text-feedback-error", depth: "text-feedback-error-on-depth" },
};

const textColor: Record<NoticeType, Record<Surface, string>> = {
  info: { paper: "text-ink-muted", depth: "text-on-depth-secondary" },
  privacy: { paper: "text-ink-muted", depth: "text-on-depth-secondary" },
  warning: { paper: "text-ink-secondary", depth: "text-on-depth-secondary" },
  error: { paper: "text-feedback-error", depth: "text-feedback-error-on-depth" },
};

/**
 * Notice (Figma 5:206). Info/Privacy inline; Warning on a tinted surface;
 * Error inline red. Meaning is never carried by colour alone.
 */
export function Notice({
  type = "info",
  surface = "paper",
  className,
  role,
  id,
  children,
}: {
  type?: NoticeType;
  surface?: Surface;
  className?: string;
  role?: "alert" | "status";
  id?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      role={role}
      className={cn(
        "type-body-s flex items-start gap-2",
        type === "warning" &&
          (surface === "paper" ? "rounded-xs bg-paper-sunken p-3" : "rounded-xs bg-depth-overlay p-3"),
        className,
      )}
    >
      <Icon name={icons[type]} className={iconColor[type][surface]} />
      <p className={cn("min-w-0 flex-1", textColor[type][surface])}>{children}</p>
    </div>
  );
}
