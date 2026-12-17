// Year planning: puts a class's unit plans onto the school calendar.
// Works with any PrismaClient so the seed script and the app share it.

import type { PrismaClient } from "../app/generated/prisma/client";
import { remainingSlots, todayUTC, type CalendarEventInput } from "./school-calendar";

export type TermFit = {
  termId: string;
  termName: string;
  available: number; // dated periods the calendar still gives this grade (from today)
  needed: number; // periods in this term not yet taught or skipped
};

/**
 * Re-dates one class's subject plans (section × subject × academic year).
 * Units are taken term by term, in their sequence. Periods already taught or
 * skipped keep their dates; every planned period gets the next free calendar
 * slot from `from` (today) on — the past is never filled in. Planned periods
 * that don't fit before the term's exam, and periods in terms without dates,
 * get no date.
 */
export async function scheduleClassPlans(
  db: PrismaClient,
  params: { sectionId: string; subjectId: string; academicYearId: string; gradeOrder: number; from?: Date },
): Promise<TermFit[]> {
  const from = params.from ?? todayUTC();
  const [terms, events, plans] = await Promise.all([
    db.term.findMany({ where: { academicYearId: params.academicYearId }, orderBy: { order: "asc" } }),
    db.calendarEvent.findMany({ where: { academicYearId: params.academicYearId } }),
    db.academicPlan.findMany({
      where: { sectionId: params.sectionId, subjectId: params.subjectId, academicYearId: params.academicYearId },
      include: {
        curriculumUnit: { select: { order: true } },
        periods: { orderBy: { periodNumber: "asc" }, select: { id: true, status: true } },
      },
    }),
  ]);

  const calendar: CalendarEventInput[] = events.map((e) => ({
    title: e.title,
    kind: e.kind,
    startDate: e.startDate,
    endDate: e.endDate,
    grades: e.grades,
    noClass: e.noClass,
  }));

  const updates: { id: string; date: Date | null }[] = [];
  const fits: TermFit[] = [];

  for (const term of terms) {
    const termPlans = plans
      .filter((p) => p.termId === term.id)
      .sort((a, b) => a.sequence - b.sequence || a.curriculumUnit.order - b.curriculumUnit.order);
    const toPlace = termPlans.flatMap((p) => p.periods).filter((x) => x.status === "PLANNED");

    const slots =
      term.startDate && term.endDate
        ? remainingSlots(params.gradeOrder, { startDate: term.startDate, endDate: term.endDate }, calendar, from)
        : [];
    toPlace.forEach((period, i) => updates.push({ id: period.id, date: slots[i] ?? null }));
    fits.push({ termId: term.id, termName: term.name, available: slots.length, needed: toPlace.length });
  }

  // Planned periods of units without a term are not on the calendar.
  for (const plan of plans.filter((p) => !p.termId)) {
    for (const period of plan.periods.filter((x) => x.status === "PLANNED")) {
      updates.push({ id: period.id, date: null });
    }
  }

  await db.$transaction(
    updates.map((u) => db.planPeriod.update({ where: { id: u.id }, data: { scheduledDate: u.date } })),
  );
  return fits;
}
