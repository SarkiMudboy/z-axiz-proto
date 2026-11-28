import { forwardRef } from "react";
import { Icon } from "@/components/ui/Icon";

const SHORTCUTS = [
  ["Space", "Play or pause"],
  ["← / →", "Previous or next stage"],
  ["L", "Show or hide labels"],
  ["R", "Reset the view"],
  ["+ / −", "Zoom in or out"],
  ["Esc", "Clear the selection"],
] as const;

/** Keyboard-shortcuts dialog opened from the app bar "?" button. */
export const ShortcutsHelp = forwardRef<HTMLDialogElement>(function ShortcutsHelp(_, ref) {
  return (
    <dialog
      ref={ref}
      aria-labelledby="shortcuts-title"
      className="m-auto w-[min(420px,calc(100vw-40px))] rounded-m border border-depth-line-strong bg-depth-raised p-6 text-on-depth-primary backdrop:bg-black/60"
    >
      <div className="flex items-center justify-between">
        <h2 id="shortcuts-title" className="type-heading-s">
          Keyboard shortcuts
        </h2>
        <form method="dialog">
          <button aria-label="Close" className="focus-ring flex size-8 items-center justify-center rounded-xs text-on-depth-secondary hover:text-on-depth-primary">
            <Icon name="x" />
          </button>
        </form>
      </div>
      <dl className="mt-4 flex flex-col">
        {SHORTCUTS.map(([key, action]) => (
          <div key={key} className="flex items-center justify-between border-t border-depth-line py-2.5">
            <dt>
              <kbd className="type-data-m rounded-xs border border-depth-line-strong px-2 py-0.5 text-on-depth-primary">{key}</kbd>
            </dt>
            <dd className="type-body-s text-on-depth-secondary">{action}</dd>
          </div>
        ))}
      </dl>
    </dialog>
  );
});
