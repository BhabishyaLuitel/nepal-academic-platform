// Authoring format for the Computer curriculum, Grades 3–7.
// Derived from "Grades 3-7 Computer Progression Map" (approved draft), which
// works backwards from CDC's Grade 9–10 Optional Computer Science curriculum.
//
// Each unit lists one lesson per period (its topic and whether it is a theory
// or practical period). Units taught in Term 3 and the Final Term also carry a
// full lesson plan for every period.

export type Term = 1 | 2 | 3 | 4;

/** A full single-period lesson plan (40 minutes). */
export type LessonPlanDef = {
  obj: string[]; // learning objectives, each tagged with its outcome code
  act: string[]; // timed teaching steps
  met?: string[]; // teaching methods (defaults by Th/Pr)
  mat: string[]; // materials
  q: string[]; // discussion questions
  prac: string[]; // practice activities
  hw: string; // homework (doable without a home computer)
  asm: string[]; // how the teacher assesses during the period
  ev: string[]; // evidence of learning collected
  rub: [criterion: string, l4: string, l3: string, l2: string, l1: string];
  np?: string; // what to do if there is no electricity
};

export type LessonDef = { t: string; k: "Th" | "Pr"; lp?: LessonPlanDef };

/** Rubric criterion: name, then level 4 → level 1 descriptors. */
export type CriterionDef = [name: string, l4: string, l3: string, l2: string, l1: string];

export type UnitDef = {
  order: number;
  title: string;
  strand: string;
  term: Term;
  product: string;
  outcomes: string[]; // coded G<grade>.<unit>.<n> in order
  competencies: string[];
  /** One learning achievement per CAS skill area, in SKILL_AREAS order. */
  achievements: [understanding: string, listening: string, practical: string, vocabulary: string, safety: string];
  rubric: { title: string; description: string; criteria: CriterionDef[] };
  lessons: LessonDef[];
};

export type GradeDef = {
  grade: number;
  /** Grade-level competencies (CDC "level competencies" for this grade). */
  competencies: string[];
  units: UnitDef[];
};

/** The five CAS register skill areas used by every Computer unit. */
export const SKILL_AREAS = [
  "Understanding",
  "Listening & Following Instructions",
  "Practical Skill",
  "Vocabulary",
  "Safety & Responsible Use",
] as const;

// Small helpers so the content files read like a syllabus.
export const th = (t: string, lp?: LessonPlanDef): LessonDef => ({ t, k: "Th", lp });
export const pr = (t: string, lp?: LessonPlanDef): LessonDef => ({ t, k: "Pr", lp });
