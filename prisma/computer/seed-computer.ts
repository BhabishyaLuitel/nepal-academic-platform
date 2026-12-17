// Seeds the Computer subject for Grades 3–7: curriculum (CDC format), CAS
// register content, unit rubrics, the school's 2083 calendar and terms, and a
// dated year plan with lesson plans for every Third Term and Final Term period.
//
// Safe to re-run: it removes the previous Computer curriculum for Grades 3–7
// (and with it any plans, scores and rubrics attached to it) and rebuilds it.

import type { PrismaClient } from "../../app/generated/prisma/client";
import type { Prisma } from "../../app/generated/prisma/client";
import { utcDate } from "../../lib/school-calendar";
import { scheduleClassPlans } from "../../lib/planning";
import { ACADEMIC_YEAR_2083, EVENTS_2083, TERMS_2083 } from "../data/calendar-2083";
import { COMPUTER_RUBRICS } from "./generic-rubrics";
import { overviewFor } from "./overview";
import { SKILL_AREAS, type GradeDef, type LessonDef } from "./types";
import { GRADE_3 } from "./grade3";
import { GRADE_4 } from "./grade4";
import { GRADE_5 } from "./grade5";
import { GRADE_6 } from "./grade6";
import { GRADE_7 } from "./grade7";
import { TERM3_2083 } from "./term3-2083";

export const COMPUTER_GRADES: GradeDef[] = [GRADE_3, GRADE_4, GRADE_5, GRADE_6, GRADE_7];

const LEVEL_LABELS = ["Advanced (4)", "Proficient (3)", "Basic (2)", "Below basic (1)"];

function lessonPlanData(lesson: LessonDef) {
  const lp = lesson.lp!;
  const methods =
    lp.met ??
    (lesson.k === "Th"
      ? ["Discussion and questioning", "Teacher demonstration"]
      : ["Demonstration, then guided practice", "Pair work: 2–3 students per computer, swapping the mouse every 5–10 minutes"]);
  return {
    objectives: lp.obj,
    activities: lp.np ? [...lp.act, `If there is no electricity: ${lp.np}`] : lp.act,
    teachingMethods: methods,
    materials: lp.mat,
    discussionQuestions: lp.q,
    practiceActivities: lp.prac,
    homework: lp.hw,
    assessmentActivities: lp.asm,
    expectedEvidence: lp.ev,
    rubric: [
      {
        criterion: lp.rub[0],
        levels: lp.rub.slice(1).map((description, i) => ({ label: LEVEL_LABELS[i], description })),
      },
    ] as Prisma.InputJsonValue,
  };
}

/** Checks the authored content before touching the database. */
export function validateComputerContent() {
  const problems: string[] = [];
  for (const grade of COMPUTER_GRADES) {
    for (const unit of grade.units) {
      const where = `Grade ${grade.grade} Unit ${unit.order}`;
      if (unit.achievements.length !== SKILL_AREAS.length) problems.push(`${where}: needs ${SKILL_AREAS.length} achievements`);
      if (unit.rubric.criteria.length !== 4) problems.push(`${where}: rubric needs 4 criteria`);
      const needsPlans = unit.term >= 3;
      unit.lessons.forEach((l, i) => {
        if (needsPlans && !l.lp) problems.push(`${where} period ${i + 1}: missing lesson plan`);
      });
      (TERM3_2083[grade.grade]?.[unit.order] ?? []).forEach((l, i) => {
        if (unit.term !== 3) problems.push(`${where}: condensed 2083 lessons given for a unit not in Term 3`);
        if (!l.lp) problems.push(`${where} condensed period ${i + 1}: missing lesson plan`);
      });
    }
  }
  if (problems.length) throw new Error("Computer content problems:\n" + problems.join("\n"));
}

export async function seedComputer(prisma: PrismaClient) {
  validateComputerContent();

  const school = (await prisma.school.findUnique({ where: { id: "springdale-demo" } })) ?? (await prisma.school.findFirst());
  if (!school) throw new Error("No school found — run the main seed first.");
  const teacher = await prisma.user.findFirst({ where: { schoolId: school.id, email: "teacher@springdale.edu.np" } });
  if (!teacher) throw new Error("Teacher account teacher@springdale.edu.np not found.");

  // --- Academic year 2083, terms and calendar -------------------------------
  await prisma.academicYear.updateMany({
    where: { schoolId: school.id, name: "2082/83 B.S." },
    data: { name: ACADEMIC_YEAR_2083.name, startDate: utcDate(ACADEMIC_YEAR_2083.startDate), endDate: utcDate(ACADEMIC_YEAR_2083.endDate) },
  });
  const hasActive = await prisma.academicYear.count({ where: { schoolId: school.id, isActive: true } });
  const year = await prisma.academicYear.upsert({
    where: { schoolId_name: { schoolId: school.id, name: ACADEMIC_YEAR_2083.name } },
    update: {},
    create: {
      schoolId: school.id,
      name: ACADEMIC_YEAR_2083.name,
      startDate: utcDate(ACADEMIC_YEAR_2083.startDate),
      endDate: utcDate(ACADEMIC_YEAR_2083.endDate),
      isActive: hasActive === 0,
    },
  });

  const termByOrder: Record<number, { id: string }> = {};
  for (const t of TERMS_2083) {
    const data = {
      name: t.name,
      startDate: t.startDate ? utcDate(t.startDate) : null,
      endDate: t.endDate ? utcDate(t.endDate) : null,
      examStart: t.examStart ? utcDate(t.examStart) : null,
      examEnd: t.examEnd ? utcDate(t.examEnd) : null,
      resultDate: t.resultDate ? utcDate(t.resultDate) : null,
    };
    termByOrder[t.order] = await prisma.term.upsert({
      where: { academicYearId_order: { academicYearId: year.id, order: t.order } },
      update: data,
      create: { academicYearId: year.id, order: t.order, ...data },
    });
  }

  await prisma.calendarEvent.deleteMany({ where: { academicYearId: year.id } });
  await prisma.calendarEvent.createMany({
    data: EVENTS_2083.map((e) => ({
      academicYearId: year.id,
      title: e.title,
      bsLabel: e.bs,
      kind: e.kind,
      startDate: utcDate(e.start),
      endDate: utcDate(e.end ?? e.start),
      grades: e.grades ?? [],
      noClass: e.noClass ?? false,
    })),
  });

  // --- Grades 6–7 (Computer runs to Grade 7) and exam weights ---------------
  for (const order of [6, 7]) {
    const grade = await prisma.grade.upsert({
      where: { schoolId_name: { schoolId: school.id, name: `Grade ${order}` } },
      update: {},
      create: { schoolId: school.id, name: `Grade ${order}`, order },
    });
    await prisma.section.upsert({
      where: { gradeId_name: { gradeId: grade.id, name: "A" } },
      update: {},
      create: { gradeId: grade.id, name: "A" },
    });
  }
  await prisma.grade.updateMany({ where: { schoolId: school.id, order: { gte: 6 } }, data: { examWeight: 50 } });

  const computer = await prisma.subject.upsert({
    where: { schoolId_name: { schoolId: school.id, name: "Computer" } },
    update: {},
    create: { schoolId: school.id, name: "Computer", code: "COMP" },
  });

  // --- Replace the Computer curriculum --------------------------------------
  const gradeNames = COMPUTER_GRADES.map((g) => `Grade ${g.grade}`);
  await prisma.curriculumSubject.deleteMany({
    where: { name: "Computer", curriculumGrade: { name: { in: gradeNames } } },
  });

  let lessonPlanCount = 0;
  for (const gradeDef of COMPUTER_GRADES) {
    const gradeName = `Grade ${gradeDef.grade}`;
    const curriculumGrade = await prisma.curriculumGrade.upsert({
      where: { name: gradeName },
      update: {},
      create: { name: gradeName },
    });
    const subject = await prisma.curriculumSubject.create({
      data: {
        curriculumGradeId: curriculumGrade.id,
        name: "Computer",
        overview: overviewFor(gradeDef) as unknown as Prisma.InputJsonValue,
        skillAreas: { create: SKILL_AREAS.map((name, i) => ({ name, order: i + 1 })) },
      },
      include: { skillAreas: { orderBy: { order: "asc" } } },
    });

    // The school's four core rubrics (computer-lab version), subject-wide.
    for (const [i, r] of COMPUTER_RUBRICS.entries()) {
      await prisma.rubric.create({
        data: {
          curriculumSubjectId: subject.id,
          title: r.title,
          description: r.description,
          order: i + 1,
          criteria: { create: r.criteria.map((c, j) => ({ ...c, order: j + 1 })) },
        },
      });
    }

    const unitIds: Record<number, string> = {};
    for (const unit of gradeDef.units) {
      const theory = unit.lessons.filter((l) => l.k === "Th").length;
      const created = await prisma.curriculumUnit.create({
        data: {
          curriculumSubjectId: subject.id,
          title: unit.title,
          order: unit.order,
          strand: unit.strand,
          theoryPeriods: theory,
          practicalPeriods: unit.lessons.length - theory,
          product: unit.product,
          topics: { create: unit.lessons.map((l, i) => ({ title: l.t, order: i + 1, kind: l.k })) },
          learningOutcomes: {
            create: unit.outcomes.map((description, i) => ({
              code: `G${gradeDef.grade}.${unit.order}.${i + 1}`,
              description,
            })),
          },
          competencies: { create: unit.competencies.map((description) => ({ description })) },
          learningAchievements: {
            create: unit.achievements.map((description, i) => ({
              skillAreaId: subject.skillAreas[i].id,
              description,
            })),
          },
          customRubrics: {
            create: {
              curriculumSubjectId: subject.id,
              title: unit.rubric.title,
              description: unit.rubric.description,
              order: 1,
              criteria: {
                create: unit.rubric.criteria.map(([name, level4, level3, level2, level1], j) => ({
                  name, level4, level3, level2, level1, order: j + 1,
                })),
              },
            },
          },
        },
      });
      unitIds[unit.order] = created.id;
    }

    // --- Year plan for the class (Section A) --------------------------------
    const grade = await prisma.grade.findUniqueOrThrow({
      where: { schoolId_name: { schoolId: school.id, name: gradeName } },
      include: { sections: { where: { name: "A" } } },
    });
    const section = grade.sections[0];
    await prisma.teacherAssignment.upsert({
      where: {
        teacherId_subjectId_gradeId_sectionId_academicYearId: {
          teacherId: teacher.id, subjectId: computer.id, gradeId: grade.id, sectionId: section.id, academicYearId: year.id,
        },
      },
      update: {},
      create: { teacherId: teacher.id, subjectId: computer.id, gradeId: grade.id, sectionId: section.id, academicYearId: year.id },
    });

    const sequenceInTerm: Record<number, number> = {};
    for (const unit of gradeDef.units) {
      const topics = await prisma.curriculumTopic.findMany({
        where: { curriculumUnitId: unitIds[unit.order] },
        orderBy: { order: "asc" },
      });
      sequenceInTerm[unit.term] = (sequenceInTerm[unit.term] ?? 0) + 1;
      const done = unit.term <= 2; // adopted mid-year: earlier terms count as taught
      // 2083 only: Third Term units are squeezed into the periods left after
      // the curriculum was adopted (see term3-2083.ts).
      const condensed = TERM3_2083[gradeDef.grade]?.[unit.order];
      const periodsData = condensed
        ? condensed.map((l, i) => ({ periodNumber: i + 1, customTopic: l.t, status: "PLANNED" as const }))
        : topics.map((topic, i) => ({
            periodNumber: i + 1,
            curriculumTopicId: topic.id,
            status: done ? ("TAUGHT" as const) : ("PLANNED" as const),
          }));
      const lessons = condensed ?? unit.lessons;
      const plan = await prisma.academicPlan.create({
        data: {
          schoolId: school.id,
          academicYearId: year.id,
          gradeId: grade.id,
          sectionId: section.id,
          subjectId: computer.id,
          curriculumUnitId: unitIds[unit.order],
          teacherId: teacher.id,
          termId: termByOrder[unit.term].id,
          sequence: sequenceInTerm[unit.term],
          periods: { create: periodsData },
        },
        include: { periods: { orderBy: { periodNumber: "asc" } } },
      });

      for (const [i, period] of plan.periods.entries()) {
        const lesson = lessons[i];
        if (!lesson.lp) continue;
        await prisma.lessonPlan.create({ data: { planPeriodId: period.id, ...lessonPlanData(lesson) } });
        lessonPlanCount++;
      }
    }

    const fits = await scheduleClassPlans(prisma, {
      sectionId: section.id,
      subjectId: computer.id,
      academicYearId: year.id,
      gradeOrder: gradeDef.grade,
    });
    const summary = fits
      .filter((f) => f.available > 0)
      .map((f) => `${f.termName} ${f.needed}/${f.available}`)
      .join(", ");
    console.log(`  Computer ${gradeName}: ${gradeDef.units.length} units; periods used/available — ${summary}`);
  }
  console.log(`  Computer lesson plans created: ${lessonPlanCount}`);
}
