"use client";

import { useActionState } from "react";
import { Camera } from "lucide-react";
import { uploadLedgerPhoto } from "@/app/teacher/assessment/[assignmentId]/[unitId]/actions";

export function LedgerPhotoPanel({
  assignmentId,
  unitId,
  studentId,
  photoDataUrl,
}: {
  assignmentId: string;
  unitId: string;
  studentId: string;
  photoDataUrl: string | null;
}) {
  const [error, formAction, isPending] = useActionState(uploadLedgerPhoto, undefined);

  return (
    <div className="cas-card self-start p-4">
      <h3 className="text-base font-medium">Paper ledger photo</h3>
      <p className="mt-1 mb-4 text-sm text-[color:var(--cas-ink-dim)]">
        Photograph the filled-in paper ledger page for this student and unit. Scores read
        from it are filled into the form for you to check and save — nothing
        is saved without your review.
      </p>

      {photoDataUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a per-student uploaded photo, not a static asset next/image can optimize
        <img
          src={photoDataUrl}
          alt="Uploaded paper ledger page"
          className="mb-4 w-full rounded-lg border border-[color:var(--cas-border)]"
        />
      )}

      <form action={formAction}>
        <input type="hidden" name="assignmentId" value={assignmentId} />
        <input type="hidden" name="unitId" value={unitId} />
        <input type="hidden" name="studentId" value={studentId} />
        <input type="file" name="photo" aria-label="Photo of the paper ledger page" accept="image/*" capture="environment" required className="cas-text" />
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-secondary mt-2 w-full"
        >
          <Camera size={18} strokeWidth={1.5} aria-hidden="true" />
          {isPending ? "Reading photo..." : photoDataUrl ? "Replace and read again" : "Upload and fill in"}
        </button>
        {error && (
          <p className="mt-2 text-sm text-[color:var(--cas-error)]" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
