"use client";

import { useEffect, useRef, useState } from "react";
import { Button, type Surface } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";
import { TextLink } from "@/components/ui/TextLink";
import { Wordmark } from "@/components/ui/Wordmark";
import { cn } from "@/lib/utils/cn";
import { COMPOSER_ANCHOR, NAV_LINKS } from "./nav";

/**
 * Global header (Figma 13:1118). Sticky; its surface follows the section
 * currently underneath it. Desktop shows inline links, mobile a menu sheet.
 */
export function SiteHeader() {
  const headerRef = useRef<HTMLElement>(null);
  const [surface, setSurface] = useState<Surface>("paper");

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const sections = document.querySelectorAll<HTMLElement>("[data-surface]");
    let observer: IntersectionObserver | undefined;

    const observe = () => {
      observer?.disconnect();
      const h = header.offsetHeight;
      // A 1px band at the header's bottom edge: whichever section crosses it
      // is the one visually underneath the header.
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              setSurface((entry.target as HTMLElement).dataset.surface as Surface);
            }
          }
        },
        { rootMargin: `-${h}px 0px -${Math.max(window.innerHeight - h - 1, 0)}px 0px` },
      );
      sections.forEach((s) => observer!.observe(s));
    };

    observe();
    window.addEventListener("resize", observe, { passive: true });
    return () => {
      window.removeEventListener("resize", observe);
      observer?.disconnect();
    };
  }, []);

  const isPaper = surface === "paper";

  return (
    <header
      ref={headerRef}
      className={cn(
        "sticky top-0 z-40 border-b transition-colors duration-200",
        isPaper ? "border-paper-line bg-paper-base" : "border-depth-line bg-depth-base",
      )}
    >
      <div className="page-container flex h-[59px] items-center justify-between lg:h-[71px]">
        <a href="#top" className="focus-ring flex items-center gap-3 rounded-xs">
          <Wordmark surface={surface} height={24} className="hidden lg:block" />
          <Wordmark surface={surface} height={20} className="lg:hidden" />
          <Tag tone={isPaper ? "outline-paper" : "outline-depth"}>Prototype</Tag>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-10 lg:flex">
          <ul className="flex items-start gap-8">
            {NAV_LINKS.map((link) => (
              <li key={link.href} className="flex">
                <TextLink kind="nav" surface={surface} href={link.href}>
                  {link.label}
                </TextLink>
              </li>
            ))}
          </ul>
          <Button
            href={COMPOSER_ANCHOR}
            data-composer-action="focus"
            variant="secondary"
            surface={surface}
            icon="arrow-down"
          >
            Try it
          </Button>
        </nav>

        <MobileMenu surface={surface} />
      </div>
    </header>
  );
}

function MobileMenu({ surface }: { surface: Surface }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const show = () => {
    dialogRef.current?.showModal();
    setOpen(true);
  };
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="mobile-menu"
        className={cn(
          "focus-ring type-ui-label flex h-11 items-center gap-2 rounded-xs lg:hidden",
          surface === "paper" ? "text-ink-primary" : "text-on-depth-primary",
        )}
      >
        Menu
        <Icon name="menu" size={20} />
      </button>

      <dialog
        ref={dialogRef}
        id="mobile-menu"
        aria-label="Menu"
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus();
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-paper-base p-0 text-ink-primary backdrop:bg-transparent open:flex open:flex-col lg:hidden"
      >
        <div className="flex h-15 shrink-0 items-center justify-between border-b border-paper-line px-5">
          <div className="flex items-center gap-3">
            <Wordmark surface="paper" height={20} />
            <Tag tone="outline-paper">Prototype</Tag>
          </div>
          <button
            type="button"
            onClick={close}
            className="focus-ring type-ui-label flex h-11 items-center gap-2 rounded-xs"
          >
            CLOSE
            <Icon name="x" size={20} />
          </button>
        </div>

        <div className="flex flex-1 flex-col justify-between px-5 pt-6 pb-8">
          <nav aria-label="Menu">
            <ul>
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={close}
                    className="group focus-ring type-display-m-mobile flex h-16 items-center justify-between border-b border-paper-line"
                  >
                    {link.label}
                    <Icon
                      name="arrow-right"
                      size={20}
                      className="transition-transform duration-120 ease-out group-hover:translate-x-1"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-4">
            <Button
              href={COMPOSER_ANCHOR}
              data-composer-action="focus"
              onClick={close}
              size="L"
              fullWidth
              icon="arrow-down"
            >
              Try it
            </Button>
            <p className="type-body-s text-ink-muted">
              z-axis is a prototype with limited concept coverage.
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}
