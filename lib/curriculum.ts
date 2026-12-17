// Shape of CurriculumSubject.overview — the CDC-format front matter of a
// subject curriculum for one grade (introduction, competencies, learning
// facilitation, evaluation method, exam blueprint).

export type ExamSection = { section: string; marks: number; detail: string };

export type ExamBlueprint = {
  term: string;
  units: string;
  fullMarks: number;
  sections: ExamSection[];
};

export type CurriculumOverview = {
  introduction: string[];
  competencies: string[];
  time: { periodsPerWeek: number; minutesPerPeriod: number; theory: number; practical: number };
  facilitation: string[];
  evaluation: {
    summary: string;
    components: { name: string; share: string; detail: string }[];
    tools: string[];
    process: string[];
    remedial: string[];
  };
  examBlueprints?: ExamBlueprint[];
  /** Recommended term for each unit in the 2083 year plan. */
  scope: { unit: number; term: string }[];
  assumptions: string[];
};

export function parseOverview(value: unknown): CurriculumOverview | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<CurriculumOverview>;
  if (!Array.isArray(v.introduction) || !v.evaluation) return null;
  return v as CurriculumOverview;
}

export const TERM_NAMES: Record<number, string> = {
  1: "First Term",
  2: "Second Term",
  3: "Third Term",
  4: "Final Term",
};
