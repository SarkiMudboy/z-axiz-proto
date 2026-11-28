import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";
import { TextLink } from "@/components/ui/TextLink";
import { Wordmark } from "@/components/ui/Wordmark";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "#how-it-works", label: "How it works" },
      { href: "#concepts", label: "Supported concepts" },
      { href: "#viewer", label: "The viewer" },
    ],
  },
  {
    title: "About",
    // "Privacy & uploads" and "Terms" have no destination pages yet
    // (handoff §4.1). Privacy points at the limits section; Terms is omitted
    // rather than shipped as a dead link.
    links: [
      { href: "#limits", label: "Limits & privacy" },
      { href: "#limits", label: "Privacy & uploads" },
    ],
  },
] as const;

/** Footer (Figma 13:1173). */
export function SiteFooter() {
  return (
    <footer data-surface="depth" className="bg-depth-base text-on-depth-primary">
      <div className="page-container flex flex-col gap-8 py-12 lg:flex-row lg:gap-0 lg:py-24">
        <div className="flex flex-col items-start gap-4 lg:w-[660px] lg:shrink-0">
          <Wordmark surface="depth" />
          <p className="type-body-s max-w-[350px] text-on-depth-secondary lg:max-w-[320px]">
            Turn STEM diagrams into interactive 2D and 3D visualizations.
          </p>
          <Tag tone="outline-depth">Prototype</Tag>
        </div>

        {COLUMNS.map((column) => (
          <nav
            key={column.title}
            aria-labelledby={`footer-${column.title}`}
            className="flex flex-col gap-3 border-t border-depth-line pt-6 lg:w-[220px] lg:border-t-0 lg:pt-0"
          >
            <h2 id={`footer-${column.title}`} className="type-ui-label text-on-depth-primary">
              {column.title}
            </h2>
            <ul className="flex flex-col items-start gap-3">
              {column.links.map((link) => (
                <li key={link.label} className="flex">
                  <TextLink kind="footer" surface="depth" href={link.href}>
                    {link.label}
                  </TextLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-depth-line">
        <div className="page-container type-label-m flex flex-col items-start gap-2 pt-5 pb-8 text-on-depth-muted lg:flex-row lg:items-start lg:justify-between lg:py-6">
          <p>© 2026 z-axis</p>
          <p>Prototype — limited concept coverage</p>
          <a
            href="#top"
            className="group focus-ring flex items-center gap-1.5 rounded-xs text-on-depth-primary hover:underline"
          >
            Back to top
            <Icon
              name="arrow-up"
              size={14}
              className="transition-transform duration-120 ease-out group-hover:-translate-y-0.5"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
