// Exports the Computer lesson plans (Grades 3–7, Section A, dated terms of the
// active academic year) from the database to one Word-ready JSON spec per
// grade. Teachers' edits in the app are included.
//
//   npx tsx scripts/export-lesson-plans.ts "<output folder>"
//   py "<skills>/nepal-cdc-curriculum/scripts/render_doc.py" "<file>.json" "<file>.docx"
//
// The JSON format is the one read by the nepal-cdc-curriculum skill's
// render_doc.py (headings, paragraphs, bullets, tables, kv, box, page_break).

import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "../app/generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";
import { formatSchoolDate, todayUTC } from "../lib/school-calendar.ts";
import { parseOverview } from "../lib/curriculum.ts";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const SUBJECT = "Computer";
const GRADES = [3, 4, 5, 6, 7];
const SCHOOL = "Shree Springdale English Boarding School, Bhaktapur";

type Block = Record<string, unknown>;
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const outcomeCodes = (objectives: string[]) =>
  [...new Set(objectives.flatMap((o) => [...o.matchAll(/\((G[\d.–-]+(?:[\s,]*G?[\d.–-]+)*)\)/g)].map((m) => m[1])))].join(", ");

async function exportGrade(gradeOrder: number, outDir: string) {
  const grade = await prisma.grade.findFirst({
    where: { order: gradeOrder, sections: { some: { name: "A" } } },
    include: { sections: { where: { name: "A" } } },
  });
  const year = await prisma.academicYear.findFirst({ where: { isActive: true } });
  const subject = await prisma.subject.findFirst({ where: { name: SUBJECT } });
  if (!grade || !year || !subject) return null;
  const section = grade.sections[0];

  const curriculumSubject = await prisma.curriculumSubject.findFirst({
    where: { name: SUBJECT, curriculumGrade: { name: grade.name } },
  });
  const overview = parseOverview(curriculumSubject?.overview);
  const terms = (await prisma.term.findMany({ where: { academicYearId: year.id }, orderBy: { order: "asc" } })).filter(
    (t) => t.startDate,
  );

  const blocks: Block[] = [];
  blocks.push({ type: "heading", level: 1, text: "How to use these plans" });
  blocks.push({
    type: "bullets",
    items: [
      "Each unit starts with the unit at a glance and a period-by-period table, followed by a full plan for every period and the unit's CAS assessment.",
      "Objectives carry their learning-outcome codes (G4.5.2 = Grade 4, Unit 5, outcome 2). Score the unit's five CAS achievements 1–4 in the register at the end of the unit, using the unit rubric and the evidence collected each period.",
      "Timings assume a 40-minute period with 2–3 students per computer. Practical periods include a 'Without electricity' plan.",
      "Dates follow the school's Academic Calendar 2083 B.S. (one period early in the week, one later). If a class is missed, mark it in the app and use 'Re-date from calendar'.",
      "In 2083 the Third Term units are condensed into the periods left after the curriculum was adopted; the full unit plans apply from 2084.",
    ],
  });
  if (overview) {
    blocks.push({ type: "heading", level: 2, text: "Evaluation" });
    blocks.push({ type: "paragraph", text: overview.evaluation.summary });
    blocks.push({ type: "bullets", items: overview.evaluation.remedial });
  }

  let periodCount = 0;
  for (const term of terms) {
    const plans = await prisma.academicPlan.findMany({
      where: { sectionId: section.id, subjectId: subject.id, academicYearId: year.id, termId: term.id },
      include: {
        curriculumUnit: {
          include: {
            learningOutcomes: { orderBy: { code: "asc" } },
            learningAchievements: { include: { skillArea: true }, orderBy: { skillArea: { order: "asc" } } },
            customRubrics: { where: { createdByTeacherId: null }, include: { criteria: { orderBy: { order: "asc" } } } },
          },
        },
        periods: { orderBy: { periodNumber: "asc" }, include: { curriculumTopic: true, lessonPlan: true } },
      },
    });
    plans.sort((a, b) => a.sequence - b.sequence || a.curriculumUnit.order - b.curriculumUnit.order);
    if (plans.length === 0) continue;

    // ---- Term at a glance
    blocks.push({ type: "page_break" });
    blocks.push({ type: "heading", level: 1, text: `${term.name}` });
    blocks.push({
      type: "paragraph",
      text: `**Teaching:** ${formatSchoolDate(term.startDate, { weekday: false })} – ${formatSchoolDate(term.endDate, { weekday: false })}` +
        (term.examStart ? `  ·  **Exam:** ${formatSchoolDate(term.examStart, { weekday: false })} – ${formatSchoolDate(term.examEnd, { weekday: false })}` : ""),
    });
    const glance: unknown[] = [];
    for (const plan of plans) {
      glance.push({ span: `Unit ${plan.curriculumUnit.order}: ${plan.curriculumUnit.title}` });
      for (const p of plan.periods) {
        glance.push([
          String(p.periodNumber),
          p.scheduledDate ? formatSchoolDate(p.scheduledDate) : "—",
          p.curriculumTopic?.title ?? p.customTopic ?? "—",
          p.status === "TAUGHT" ? "Taught" : p.status === "SKIPPED" ? "Skipped" : "",
        ]);
      }
    }
    blocks.push({ type: "table", caption: "Term at a glance", columns: ["Period", "Date", "Topic", "Status"], widths: [0.7, 2.2, 4.6, 1.0], rows: glance });

    const blueprint = overview?.examBlueprints?.find((b) => b.term === term.name);
    if (blueprint) {
      blocks.push({ type: "heading", level: 2, text: `${term.name} examination — ${blueprint.fullMarks} full marks` });
      blocks.push({ type: "paragraph", text: `Covers: ${blueprint.units}` });
      blocks.push({
        type: "table",
        columns: ["Section", "Marks", "Questions"],
        widths: [1.8, 0.7, 5.5],
        rows: blueprint.sections.map((s) => [s.section, String(s.marks), s.detail]),
      });
    }

    // ---- Units
    for (const plan of plans) {
      const unit = plan.curriculumUnit;
      const fullPeriods = (unit.theoryPeriods ?? 0) + (unit.practicalPeriods ?? 0);
      const dates = plan.periods.map((p) => p.scheduledDate).filter((d): d is Date => !!d);
      blocks.push({ type: "page_break" });
      blocks.push({ type: "heading", level: 2, text: `Unit ${unit.order}: ${unit.title}` });
      blocks.push({
        type: "kv",
        rows: [
          ["School", SCHOOL],
          ["Subject / Grade", `${SUBJECT} / ${grade.name} ${section.name}`],
          ["Term", `${term.name}, ${year.name}`],
          ["Strand", unit.strand ?? "—"],
          [
            "Periods",
            plan.periods.length === fullPeriods
              ? `${unit.theoryPeriods} theory + ${unit.practicalPeriods} practical = ${fullPeriods} periods of 40 minutes`
              : `${plan.periods.length} periods this year (condensed; the full unit has ${fullPeriods})`,
          ],
          ["Dates", dates.length ? `${formatSchoolDate(dates[0])} – ${formatSchoolDate(dates[dates.length - 1])}` : "Not dated"],
          ["Learning outcomes", unit.learningOutcomes.map((o) => `**${o.code}** ${o.description}`)],
          ["Students make", unit.product ?? "—"],
        ],
      });

      blocks.push({ type: "heading", level: 3, text: "Period-by-period plan" });
      blocks.push({
        type: "table",
        columns: ["Period", "Date", "Focus", "Outcomes", "Check for"],
        widths: [0.7, 1.8, 2.8, 1.2, 2.5],
        font_size: 9,
        rows: plan.periods.map((p) => {
          const lp = p.lessonPlan;
          const rubric = (lp?.rubric ?? []) as { criterion: string }[];
          const kind = p.curriculumTopic?.kind ? ` (${p.curriculumTopic.kind})` : "";
          return [
            `${p.periodNumber}${kind}`,
            p.scheduledDate ? formatSchoolDate(p.scheduledDate) : "—",
            p.curriculumTopic?.title ?? p.customTopic ?? "—",
            lp ? outcomeCodes(arr(lp.objectives)) : "",
            rubric[0]?.criterion ?? "",
          ];
        }),
      });

      for (const p of plan.periods) {
        const lp = p.lessonPlan;
        const topic = p.curriculumTopic?.title ?? p.customTopic ?? "Untitled period";
        const when = p.scheduledDate ? ` · ${formatSchoolDate(p.scheduledDate)}` : "";
        blocks.push({ type: "heading", level: 3, text: `Period ${p.periodNumber}${when} — ${topic}` });
        if (!lp) {
          blocks.push({ type: "paragraph", text: "No lesson plan has been written for this period yet.", muted: true });
          continue;
        }
        periodCount++;
        const activities = arr(lp.activities);
        const noPower = activities.filter((a) => a.startsWith("If there is no electricity:"));
        const steps = activities.filter((a) => !a.startsWith("If there is no electricity:"));
        const rubric = (lp.rubric ?? []) as { criterion: string; levels: { label: string; description: string }[] }[];
        const rows: [string, string | string[]][] = [
          ["Learning objectives", arr(lp.objectives)],
          ["Teaching steps", steps.map((s, i) => `${i + 1}. ${s}`).join("\n")],
          ["Methods", arr(lp.teachingMethods)],
          ["Materials", arr(lp.materials)],
          ["Discussion questions", arr(lp.discussionQuestions)],
          ["Practice", arr(lp.practiceActivities)],
          ["Homework", lp.homework ?? "—"],
          ["Assessment", arr(lp.assessmentActivities)],
          ["Evidence", arr(lp.expectedEvidence)],
        ];
        for (const r of rubric) {
          rows.push([`Rubric: ${r.criterion}`, r.levels.map((l) => `${l.label}: ${l.description}`).join("\n")]);
        }
        if (noPower.length) rows.push(["Without electricity", noPower.map((a) => a.replace("If there is no electricity: ", "")).join("\n")]);
        blocks.push({ type: "kv", rows });
      }

      blocks.push({ type: "heading", level: 3, text: `Unit ${unit.order} assessment (CAS)` });
      blocks.push({
        type: "table",
        caption: "Learning achievements in the CAS register — score each 1–4 at the end of the unit",
        columns: ["Skill area", "Learning achievement"],
        widths: [2.2, 6],
        rows: unit.learningAchievements.map((a) => [a.skillArea.name, a.description]),
      });
      for (const rubric of unit.customRubrics) {
        blocks.push({ type: "paragraph", text: `**${rubric.title}** — ${rubric.description}` });
        blocks.push({
          type: "table",
          columns: ["Criterion", "4 Advanced", "3 Proficient", "2 Basic", "1 Below basic"],
          widths: [1.4, 1.8, 1.8, 1.8, 1.8],
          font_size: 8.5,
          rows: rubric.criteria.map((c) => [c.name, c.level4, c.level3, c.level2, c.level1]),
        });
      }
    }
  }

  const spec = {
    org: SCHOOL,
    title: "Computer Lesson Plans",
    subtitle: `${grade.name} · Third Term and Final Term · ${year.name}`,
    title_notes: [
      `Section ${section.name} · 2 periods a week × 40 minutes`,
      overview?.evaluation.summary ?? "",
      `Exported from the Academic Workflow Platform on ${formatSchoolDate(todayUTC())}. Includes any edits made in the app.`,
    ].filter(Boolean),
    header_text: `${grade.name} Computer · Lesson plans ${year.name}`,
    footer_text: "Springdale English Boarding School",
    blocks,
  };
  const file = join(outDir, `${grade.name} Computer Lesson Plans 2083.json`);
  writeFileSync(file, JSON.stringify(spec, null, 2), "utf-8");
  return { file, periodCount };
}

async function main() {
  const outDir = process.argv[2];
  if (!outDir) throw new Error("Usage: npx tsx scripts/export-lesson-plans.ts <output folder>");
  mkdirSync(outDir, { recursive: true });
  for (const g of GRADES) {
    const r = await exportGrade(g, outDir);
    console.log(r ? `${r.file} — ${r.periodCount} lesson plans` : `Grade ${g}: nothing to export`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
