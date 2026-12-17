"use client";

import { useState } from "react";
import { HelpCircle, X } from "lucide-react";

/**
 * A toggleable side panel with usage guidance, matching the request for a
 * "side div" explaining how the CAS system and rubrics work — so a
 * non-technical teacher/admin never has to guess or be re-trained. Content is
 * passed as children so teacher and admin pages can show different guidance
 * from the same shell.
 */
export function GuidePanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-secondary"
      >
        <HelpCircle size={18} strokeWidth={1.5} aria-hidden="true" />
        Help
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close guide"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/30"
          />
          <div className="relative flex h-full w-full max-w-sm flex-col overflow-y-auto bg-[color:var(--cas-surface)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">{title}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="-mr-3 flex size-11 items-center justify-center rounded-lg text-[color:var(--cas-ink-dim)] hover:bg-[color:var(--cas-surface-2)]"
              >
                <X size={20} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 space-y-6 text-[15px] text-[color:var(--cas-ink-dim)]">{children}</div>
          </div>
        </div>
      )}
    </>
  );
}

export function GuideSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 text-base font-medium">{title}</h3>
      <div className="space-y-2 leading-relaxed">{children}</div>
    </section>
  );
}
