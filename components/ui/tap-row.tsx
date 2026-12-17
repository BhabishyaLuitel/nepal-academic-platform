import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** A big, full-width row to tap: title, a short detail line, and an arrow. */
export function TapRow({
  href,
  title,
  detail,
}: {
  href: string;
  title: React.ReactNode;
  detail?: React.ReactNode;
}) {
  return (
    <Link href={href} className="cas-card flex min-h-16 items-center justify-between gap-4 px-4 py-3">
      <span className="min-w-0">
        <span className="block text-base font-medium">{title}</span>
        {detail && <span className="mt-1 block text-sm text-[color:var(--cas-ink-dim)]">{detail}</span>}
      </span>
      <ChevronRight
        size={20}
        strokeWidth={1.5}
        aria-hidden="true"
        className="shrink-0 text-[color:var(--cas-ink-faint)]"
      />
    </Link>
  );
}
