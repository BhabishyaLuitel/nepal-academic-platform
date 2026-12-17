import Link from "next/link";
import { redirect } from "next/navigation";
import {
  LayoutDashboard,
  CalendarRange,
  School,
  Users,
  BookMarked,
  UserRound,
  ClipboardList,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { SignOutButton } from "@/components/sign-out-button";

const icon = { size: 18, strokeWidth: 1.5, "aria-hidden": true } as const;

const navItems: NavItem[] = [
  { href: "/admin", label: "Overview", icon: <LayoutDashboard {...icon} />, exact: true },
  { href: "/admin/academic-years", label: "Academic years", icon: <CalendarRange {...icon} /> },
  { href: "/admin/grades", label: "Grades & sections", icon: <School {...icon} /> },
  { href: "/admin/students", label: "Students", icon: <Users {...icon} /> },
  { href: "/admin/subjects", label: "Subjects", icon: <BookMarked {...icon} /> },
  { href: "/admin/teachers", label: "Teachers", icon: <UserRound {...icon} /> },
  { href: "/admin/assignments", label: "Who teaches what", icon: <ClipboardList {...icon} /> },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "SCHOOL_ADMIN") {
    redirect("/login");
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="flex flex-col border-b border-[color:var(--cas-border)] bg-[color:var(--cas-surface)] p-4 lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <Link href="/admin" className="px-3 py-2 font-heading text-xl font-medium">
          Springdale
        </Link>
        <nav aria-label="Main" className="mt-4 flex flex-wrap gap-1 lg:flex-col">
          <NavLinks items={navItems} variant="side" />
        </nav>
        <div className="mt-4 flex items-center justify-between gap-2 lg:mt-auto lg:block lg:border-t lg:border-[color:var(--cas-border)] lg:pt-4">
          <p className="px-3 text-[15px] font-medium">{session.user.name}</p>
          <SignOutButton />
        </div>
      </aside>
      <main className="w-full max-w-[1280px] px-4 py-8 lg:px-8">{children}</main>
    </div>
  );
}
