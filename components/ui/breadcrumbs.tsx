import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type Crumb = { label: string; href?: string };

/**
 * A visible way back through nested pages. Less confident users often don't
 * think to use the browser back button. On a phone it is one clear "back to"
 * link; on a computer there is room for the whole trail.
 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const parent = items.slice(0, -1).findLast((item) => item.href);
  return (
    <nav aria-label="Breadcrumb" className="mb-2 text-sm text-[color:var(--cas-ink-dim)]">
      {parent && (
        <Link href={parent.href!} className="-ml-1 inline-flex min-h-11 items-center gap-1 font-medium text-[color:var(--cas-accent)] md:hidden">
          <ChevronLeft size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
          {parent.label}
        </Link>
      )}
      <ol className="hidden flex-wrap items-center gap-1 md:flex">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={index} className="flex items-center gap-1">
              {index > 0 && <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />}
              {item.href && !isLast ? (
                <Link href={item.href} className="hover:text-[color:var(--cas-accent)] hover:underline">
                  {item.label}
                </Link>
              ) : (
                <span aria-current={isLast ? "page" : undefined}>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
