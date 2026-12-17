import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutGrid, BookOpen, ClipboardCheck, FileText } from "lucide-react";
import { auth } from "@/lib/auth";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { SignOutButton } from "@/components/sign-out-button";

const icon = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;

const navItems: NavItem[] = [
  {
    href: "/teacher",
    label: "Classes",
    icon: <LayoutGrid {...icon} />,
    exact: true,
    also: ["/teacher/planning", "/teacher/lesson-plans", "/teacher/exams"],
  },
  { href: "/teacher/assessment", label: "Marks", icon: <ClipboardCheck {...icon} /> },
  { href: "/teacher/report-card", label: "Reports", icon: <FileText {...icon} /> },
  { href: "/teacher/curriculum", label: "Curriculum", icon: <BookOpen {...icon} /> },
];

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "TEACHER") {
    redirect("/login");
  }

  return (
    <div className="has-phone-menu min-h-screen">
      <header className="border-b border-[color:var(--cas-border)] bg-[color:var(--cas-surface)]">
        <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-4 pl-4 pr-1 md:min-h-16 md:px-8">
          <Link href="/teacher" className="font-heading text-lg font-medium">
            Springdale
          </Link>
          <nav aria-label="Main" className="hidden gap-1 md:flex">
            <NavLinks items={navItems} variant="bar" />
          </nav>
          <div className="flex min-w-0 items-center">
            <span className="truncate text-sm text-[color:var(--cas-ink-dim)]">{session.user.name}</span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-4 pb-[calc(var(--menu-height)+32px)] md:px-8 md:pt-8">
        {children}
      </main>

      {/* Phone menu: always at the thumb, always showing where you are */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-[color:var(--cas-border-strong)] bg-[color:var(--cas-surface)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <NavLinks items={navItems} variant="bottom" />
      </nav>
    </div>
  );
}
