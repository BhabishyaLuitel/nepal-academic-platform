"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ redirectTo: "/login" })}
      className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-[15px] text-[color:var(--cas-ink-dim)] hover:bg-[color:var(--cas-surface-2)] hover:text-[color:var(--cas-ink)]"
    >
      <LogOut size={18} strokeWidth={1.5} aria-hidden="true" />
      Sign out
    </button>
  );
}
