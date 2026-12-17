"use client";

import { useFormStatus } from "react-dom";

export function PendingButton({
  children,
  pendingLabel,
  icon,
}: {
  children: React.ReactNode;
  pendingLabel: string;
  icon?: React.ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} className="btn btn-primary shrink-0">
      {icon && !pending && icon}
      {pending ? pendingLabel : children}
    </button>
  );
}
