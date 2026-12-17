import { type InputHTMLAttributes, type SelectHTMLAttributes, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// Fields and buttons are at least 44px tall with 16px text (see .cas-text and
// .btn in globals.css): small text and small tap targets are two of the most
// common barriers for less tech-confident and older users.
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1 text-[15px] font-medium">
      <span className="block">{label}</span>
      {children}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className="cas-text" />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className="cas-text" />;
}

export function SubmitButton({
  children,
  icon: Icon,
  variant = "primary",
}: {
  children: ReactNode;
  icon?: LucideIcon;
  variant?: "primary" | "secondary";
}) {
  return (
    <button type="submit" className={`btn btn-${variant}`}>
      {Icon && <Icon size={18} strokeWidth={1.5} aria-hidden="true" />}
      {children}
    </button>
  );
}
