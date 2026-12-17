"use client";

import { useState } from "react";
import { ACHIEVEMENT_LEVELS, computeRubricResult } from "@/lib/grading";

type Criterion = {
  id: string;
  name: string;
  level4: string;
  level3: string;
  level2: string;
  level1: string;
};

type RubricData = {
  id: string;
  title: string;
  description: string;
  criteria: Criterion[];
};

const LEVEL_HEADS = ACHIEVEMENT_LEVELS.map((l) => ({ level: l.level, label: `${l.level} ${l.label}` })).reverse();

/**
 * Level cells are click/keyboard-selectable but never contenteditable — a
 * cell that's both lets the browser's native focus-on-mousedown race ahead
 * of any JS click-vs-edit guard, so a real click can't tell "select" from
 * "start editing" apart (confirmed in the reference artifact this mirrors).
 * Editable text, where needed, must live in a separate element.
 */
export function RubricScorer({
  rubrics,
  initialScores,
}: {
  rubrics: RubricData[];
  initialScores: Record<string, number>;
}) {
  const [scores, setScores] = useState<Record<string, number>>(initialScores);

  function selectLevel(criterionId: string, level: number) {
    setScores((prev) => ({ ...prev, [criterionId]: level }));
  }

  return (
    <div className="space-y-6">
      {rubrics.map((rubric) => {
        const result = computeRubricResult(
          rubric.criteria.map((c) => ({ level: scores[c.id] ?? null })),
        );
        const anyScored = rubric.criteria.some((c) => scores[c.id] != null);

        return (
          <div key={rubric.id} className="cas-card md:overflow-x-auto">
            <div className="border-b border-[color:var(--cas-border-strong)] p-4">
              <h3 className="text-base font-medium">{rubric.title}</h3>
              <p className="mt-1 text-[15px] text-[color:var(--cas-ink-dim)]">{rubric.description}</p>
            </div>
            <table className="cas-table cas-stack md:min-w-[760px]">
              <thead>
                <tr>
                  <th>Criterion</th>
                  {LEVEL_HEADS.map((h) => (
                    <th key={h.level}>{h.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rubric.criteria.map((c) => {
                  const selected = scores[c.id];
                  const levelText: Record<number, string> = {
                    4: c.level4,
                    3: c.level3,
                    2: c.level2,
                    1: c.level1,
                  };
                  return (
                    <tr key={c.id}>
                      <td className="align-top text-base font-medium">{c.name}</td>
                      {LEVEL_HEADS.map((h) => {
                        const isSelected = selected === h.level;
                        return (
                          <td
                            key={h.level}
                            data-label={h.label}
                            tabIndex={0}
                            role="button"
                            aria-pressed={isSelected}
                            onClick={() => selectLevel(c.id, h.level)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                selectLevel(c.id, h.level);
                              }
                            }}
                            className={`level-cell wide ${isSelected ? "selected" : ""}`}
                          >
                            {levelText[h.level]}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="border-t border-[color:var(--cas-border-strong)] p-4 text-[15px] text-[color:var(--cas-ink-dim)]">
              Total{" "}
              <span className="cas-readout">
                {result.sum} / {result.totalPossible}
              </span>
              {anyScored && (
                <>
                  {" "}
                  · {result.percentage.toFixed(1)}% ·{" "}
                  <span className="cas-readout grade">
                    {result.grade} (GPA {result.gpa})
                  </span>
                </>
              )}
            </p>
            {rubric.criteria.map((c) => (
              <input key={c.id} type="hidden" name={`rubric_${c.id}`} value={scores[c.id] ?? ""} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
