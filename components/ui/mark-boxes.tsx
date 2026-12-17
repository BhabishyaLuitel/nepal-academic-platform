"use client";

import { useState } from "react";
import { ACHIEVEMENT_LEVELS } from "@/lib/grading";

/**
 * The 1-4 mark as four boxes to tap, like the boxes in the paper record book.
 * Submits the same field a dropdown would: "1".."4", or "" when empty.
 *
 * Tapping the chosen box again clears it. `keepSaved` turns that off for a
 * mark that is already stored, for forms whose save ignores empty marks —
 * otherwise the box would look cleared while the old mark stayed.
 */
export function MarkBoxes({
  name,
  defaultValue,
  label,
  keepSaved = false,
}: {
  name: string;
  defaultValue: number | null | undefined;
  /** Who and what is being marked, for screen readers. */
  label: string;
  keepSaved?: boolean;
}) {
  const [value, setValue] = useState<number | null>(defaultValue ?? null);
  const canClear = !keepSaved || defaultValue == null;

  return (
    <div role="group" aria-label={label} className="mark-boxes">
      <input type="hidden" name={name} value={value ?? ""} />
      {ACHIEVEMENT_LEVELS.map(({ level, label: levelName }) => (
        <button
          key={level}
          type="button"
          className="mark-box"
          aria-pressed={value === level}
          aria-label={`${level}, ${levelName}`}
          title={levelName}
          onClick={() => setValue(value === level && canClear ? null : level)}
        >
          {level}
        </button>
      ))}
    </div>
  );
}
