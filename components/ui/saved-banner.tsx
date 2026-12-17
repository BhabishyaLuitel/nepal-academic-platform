import { CheckCircle2 } from "lucide-react";

/**
 * Explicit confirmation after a save. Users who are unsure of themselves
 * around technology often worry a tap "didn't work" or that they broke
 * something — the page silently re-rendering isn't enough reassurance
 * (Nielsen's "visibility of system status").
 */
export function SavedBanner({ message = "Saved" }: { message?: string }) {
  return (
    <div
      role="status"
      className="mt-6 flex items-center gap-3 rounded-lg bg-[color:var(--cas-accent-soft)] px-4 py-3 text-base font-medium text-[color:var(--cas-accent-dark)]"
    >
      <CheckCircle2 size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
      {message}
    </div>
  );
}
