"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ACHIEVEMENT_LEVELS } from "@/lib/grading";
import { PendingButton } from "@/components/ui/pending-button";

type CriterionDraft = { key: number; name: string; level4: string; level3: string; level2: string; level1: string };

const levelName = (level: number) => `${level} ${ACHIEVEMENT_LEVELS.find((l) => l.level === level)!.label}`;

let nextKey = 0;
function emptyCriterion(): CriterionDraft {
  nextKey += 1;
  return { key: nextKey, name: "", level4: "", level3: "", level2: "", level1: "" };
}

export function CreateRubricForm({
  action,
  hiddenFields,
}: {
  action: (formData: FormData) => void;
  hiddenFields: Record<string, string>;
}) {
  const [criteria, setCriteria] = useState<CriterionDraft[]>(() => [
    emptyCriterion(),
    emptyCriterion(),
  ]);

  function updateCriterion(key: number, field: keyof CriterionDraft, value: string) {
    setCriteria((prev) => prev.map((c) => (c.key === key ? { ...c, [field]: value } : c)));
  }

  return (
    <form action={action} className="cas-card space-y-6 p-4 md:p-6">
      {Object.entries(hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      <div>
        <label htmlFor="rubric-title" className="mb-1 block text-[15px] font-medium">Title</label>
        <input id="rubric-title" name="title" required className="cas-text" placeholder="Local heritage exploration" />
      </div>
      <div>
        <label htmlFor="rubric-description" className="mb-1 block text-[15px] font-medium">What it assesses</label>
        <input
          id="rubric-description"
          name="description"
          required
          className="cas-text"
        />
      </div>

      <div className="space-y-4">
        <p className="text-[15px] font-medium">Criteria, each marked from 4 down to 1</p>
        {criteria.map((c, i) => (
          <div key={c.key} className="space-y-2 rounded-lg border border-[color:var(--cas-border-strong)] p-4">
            <div className="flex items-center gap-2">
              <input
                name="criterionName"
                required
                value={c.name}
                onChange={(e) => updateCriterion(c.key, "name", e.target.value)}
                className="cas-text flex-1"
                placeholder={`Criterion ${i + 1} name`}
              />
              {criteria.length > 1 && (
                <button
                  type="button"
                  onClick={() => setCriteria((prev) => prev.filter((x) => x.key !== c.key))}
                  className="flex size-11 shrink-0 items-center justify-center rounded-lg text-[color:var(--cas-ink-dim)] hover:text-[color:var(--cas-error)]"
                  aria-label="Remove criterion"
                >
                  <Trash2 size={18} strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                name="criterionLevel4"
                required
                value={c.level4}
                onChange={(e) => updateCriterion(c.key, "level4", e.target.value)}
                className="cas-text"
                placeholder={levelName(4)}
                aria-label={`${levelName(4)}, criterion ${i + 1}`}
              />
              <input
                name="criterionLevel3"
                required
                value={c.level3}
                onChange={(e) => updateCriterion(c.key, "level3", e.target.value)}
                className="cas-text"
                placeholder={levelName(3)}
                aria-label={`${levelName(3)}, criterion ${i + 1}`}
              />
              <input
                name="criterionLevel2"
                required
                value={c.level2}
                onChange={(e) => updateCriterion(c.key, "level2", e.target.value)}
                className="cas-text"
                placeholder={levelName(2)}
                aria-label={`${levelName(2)}, criterion ${i + 1}`}
              />
              <input
                name="criterionLevel1"
                required
                value={c.level1}
                onChange={(e) => updateCriterion(c.key, "level1", e.target.value)}
                className="cas-text"
                placeholder={levelName(1)}
                aria-label={`${levelName(1)}, criterion ${i + 1}`}
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setCriteria((prev) => [...prev, emptyCriterion()])}
          className="btn btn-secondary"
        >
          <Plus size={18} strokeWidth={1.5} aria-hidden="true" />
          Add criterion
        </button>
      </div>

      <PendingButton pendingLabel="Creating...">Create rubric</PendingButton>
    </form>
  );
}
