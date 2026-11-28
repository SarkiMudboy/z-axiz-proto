import Link from "next/link";
import { Wordmark } from "@/components/ui/Wordmark";
import { CanvasState, type CanvasStateKind } from "./CanvasState";

/** Full-page viewer state when a specification cannot be shown at all. */
export function CanvasStatePage({ state }: { state: Exclude<CanvasStateKind, "loading"> }) {
  return (
    <div data-surface="depth" className="flex h-dvh flex-col bg-depth-base">
      <header className="flex h-13 shrink-0 items-center border-b border-depth-line px-5 lg:h-14">
        <Link href="/" className="focus-ring rounded-xs">
          <Wordmark surface="depth" height={20} />
        </Link>
      </header>
      <main id="main" className="min-h-0 flex-1">
        <CanvasState kind={state} />
      </main>
    </div>
  );
}
