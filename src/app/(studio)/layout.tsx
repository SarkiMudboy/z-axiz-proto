import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/ui/Wordmark";

/**
 * Authoring studio shell (plan Phase 4). Everything under here is gated by the
 * studio secret in middleware; there is no user/role system in this phase.
 */
export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-paper-base text-ink-primary">
      <header className="flex h-14 items-center justify-between border-b border-paper-line-strong px-5">
        <Link href="/studio" className="focus-ring flex items-center gap-2 rounded-xs">
          <Wordmark />
          <span className="type-label-m text-ink-muted">Studio</span>
        </Link>
        <nav className="type-label-button flex items-center gap-5">
          <Link href="/studio" className="focus-ring rounded-xs hover:underline">
            Drafts
          </Link>
          <Link href="/inbox" className="focus-ring rounded-xs hover:underline">
            Review
          </Link>
        </nav>
      </header>
      <main id="main">{children}</main>
    </div>
  );
}
