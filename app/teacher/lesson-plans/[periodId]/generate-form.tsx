"use client";

import { useActionState } from "react";
import { generateLessonPlan } from "./actions";

export function GenerateForm({
  periodId,
  label,
  pendingLabel,
  secondary = false,
}: {
  periodId: string;
  label: string;
  pendingLabel: string;
  secondary?: boolean;
}) {
  const [error, formAction, isPending] = useActionState(generateLessonPlan, undefined);

  return (
    <form action={formAction}>
      <input type="hidden" name="periodId" value={periodId} />
      <button
        type="submit"
        disabled={isPending}
        className={`btn ${secondary ? "btn-secondary" : "btn-primary"}`}
      >
        {isPending ? pendingLabel : label}
      </button>
      {error && (
        <p className="mt-2 text-base text-[color:var(--cas-error)]" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
