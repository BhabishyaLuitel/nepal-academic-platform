"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
  /** Other sections that belong under this menu item. */
  also?: string[];
  /** Match only this exact page, not the pages below it. */
  exact?: boolean;
};

function isCurrent(item: NavItem, pathname: string) {
  const under = (base: string) => pathname === base || pathname.startsWith(`${base}/`);
  if (item.also?.some(under)) return true;
  return item.exact ? pathname === item.href : under(item.href);
}

const itemClasses = {
  bar: "flex min-h-11 items-center gap-2 rounded-lg px-3 text-[15px] font-medium",
  side: "flex min-h-10 items-center gap-3 rounded-lg px-3 text-[15px] font-medium",
  bottom: "flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[13px] font-medium",
};

export function NavLinks({ items, variant }: { items: NavItem[]; variant: keyof typeof itemClasses }) {
  const pathname = usePathname();
  return items.map((item) => {
    const current = isCurrent(item, pathname);
    const colors = current
      ? variant === "bottom"
        ? "text-[color:var(--cas-accent)]"
        : "bg-[color:var(--cas-accent-soft)] text-[color:var(--cas-accent-dark)]"
      : "text-[color:var(--cas-ink-dim)] hover:bg-[color:var(--cas-surface-2)] hover:text-[color:var(--cas-ink)]";
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={current ? "page" : undefined}
        className={`${itemClasses[variant]} ${colors}`}
      >
        {item.icon}
        {item.label}
      </Link>
    );
  });
}
