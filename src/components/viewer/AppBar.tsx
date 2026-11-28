import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";
import { Wordmark } from "@/components/ui/Wordmark";
import { Toggle } from "./controls";

/** Viewer App Bar (Figma 41:1560): desktop and mobile. */
export function AppBar({
  title,
  subject,
  renderer,
  labelsToggle,
  labelsVisible,
  onLabelsChange,
  onHelp,
}: {
  title: string;
  subject: string;
  renderer: "2d" | "3d";
  labelsToggle: boolean;
  labelsVisible: boolean;
  onLabelsChange: (v: boolean) => void;
  onHelp: () => void;
}) {
  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-depth-line bg-depth-base px-3 md:h-14 md:px-5">
      <div className="flex min-w-0 items-center gap-3 md:gap-4">
        <Link href="/" className="focus-ring hidden shrink-0 rounded-xs md:block">
          <Wordmark surface="depth" height={20} />
        </Link>
        <span aria-hidden="true" className="hidden h-5 w-px bg-depth-line-strong md:block" />
        <Link
          href="/#try"
          aria-label="New visualization"
          className="focus-ring type-label-button flex h-11 shrink-0 items-center gap-2 rounded-xs px-1 text-on-depth-primary hover:underline"
        >
          <Icon name="arrow-left" size={16} className="md:hidden" />
          <span className="hidden md:inline">← New visualization</span>
        </Link>
        <span aria-hidden="true" className="hidden h-5 w-px bg-depth-line-strong md:block" />
        <h1 className="type-ui-title truncate text-on-depth-primary">{title}</h1>
        {/* Wrapped: Tag sets inline-flex itself, so hidden on it would not win. */}
        <span className="hidden shrink-0 lg:inline-flex">
          <Tag tone="outline-depth">{subject}</Tag>
        </span>
        <Tag tone="signal">{renderer.toUpperCase()}</Tag>
        <span className="hidden shrink-0 lg:inline-flex">
          <Tag tone="outline-depth">Prototype</Tag>
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-3 md:gap-5">
        {labelsToggle && (
          <div className="flex items-center gap-2">
            <Icon name="eye" className="text-on-depth-secondary" />
            <span aria-hidden="true" className="type-label-button hidden text-on-depth-secondary md:inline">
              Labels
            </span>
            <Toggle checked={labelsVisible} onChange={onLabelsChange} label="Show labels" />
          </div>
        )}
        <button
          type="button"
          onClick={onHelp}
          aria-label="Keyboard shortcuts"
          className="focus-ring focus-ring-bordered type-label-button hidden size-8 items-center justify-center rounded-xs border border-depth-line-strong text-on-depth-secondary hover:text-on-depth-primary md:flex"
        >
          ?
        </button>
      </div>
    </header>
  );
}
