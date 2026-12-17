import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowUp, ClipboardList, RefreshCw } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { formatSchoolDate, remainingSlots, todayUTC } from "@/lib/school-calendar";
import { addUnitToTerm, moveUnitToTerm, moveUnitWithinTerm, redateFromCalendar } from "./actions";

const KIND_LABEL: Record<string, string> = {
  HOLIDAY: "Holiday",
  EXAM: "Exam",
  EVENT: "Event",
  NATIONAL_DAY: "National day",
  INFO: "Note",
};

function dateRange(start: Date | null, end: Date | null) {
  if (!start) return "Dates not entered";
  return end && end.getTime() !== start.getTime()
    ? `${formatSchoolDate(start, { weekday: false })} – ${formatSchoolDate(end, { weekday: false })}`
    : formatSchoolDate(start, { weekday: false });
}

export default async function YearPlanPage(props: PageProps<"/teacher/planning/[assignmentId]">) {
  const { assignmentId } = await props.params;
  const session = await auth();
  const teacherId = session!.user.id;

  const assignment = await prisma.teacherAssignment.findFirst({
    where: { id: assignmentId, teacherId },
    include: { subject: true, grade: true, section: true, academicYear: true },
  });
  if (!assignment) notFound();

  const curriculumGrade = await prisma.curriculumGrade.findUnique({ where: { name: assignment.grade.name } });
  const curriculumSubject = curriculumGrade
    ? await prisma.curriculumSubject.findFirst({
        where: { curriculumGradeId: curriculumGrade.id, name: assignment.subject.name },
      })
    : null;

  const [units, terms, events, plans] = await Promise.all([
    curriculumSubject
      ? prisma.curriculumUnit.findMany({
          where: { curriculumSubjectId: curriculumSubject.id },
          orderBy: { order: "asc" },
          include: { _count: { select: { topics: true } } },
        })
      : [],
    prisma.term.findMany({ where: { academicYearId: assignment.academicYearId }, orderBy: { order: "asc" } }),
    prisma.calendarEvent.findMany({
      where: { academicYearId: assignment.academicYearId },
      orderBy: { startDate: "asc" },
    }),
    prisma.academicPlan.findMany({
      where: {
        sectionId: assignment.sectionId,
        subjectId: assignment.subjectId,
        academicYearId: assignment.academicYearId,
      },
      include: {
        curriculumUnit: true,
        periods: { orderBy: { periodNumber: "asc" }, select: { scheduledDate: true, status: true } },
      },
    }),
  ]);

  const gradeOrder = assignment.grade.order;
  const gradeEvents = events.filter((e) => e.grades.length === 0 || e.grades.includes(gradeOrder));
  const calendar = gradeEvents.map((e) => ({ ...e }));
  const plannedUnitIds = new Set(plans.map((p) => p.curriculumUnitId));
  const unplannedUnits = units.filter((u) => !plannedUnitIds.has(u.id));
  const today = todayUTC();

  const sections = [
    ...terms.map((term) => ({ term, plans: plans.filter((p) => p.termId === term.id) })),
    { term: null, plans: plans.filter((p) => !p.termId) },
  ].map((s) => ({
    ...s,
    plans: s.plans.sort((a, b) => a.sequence - b.sequence || a.curriculumUnit.order - b.curriculumUnit.order),
  }));

  // Show the calendar from the first dated term to the last result day.
  const datedTerms = terms.filter((t) => t.startDate && t.endDate);
  const spanStart = datedTerms[0]?.startDate;
  const spanEnd = datedTerms.at(-1)?.resultDate ?? datedTerms.at(-1)?.examEnd ?? datedTerms.at(-1)?.endDate;
  const termEvents =
    spanStart && spanEnd ? gradeEvents.filter((e) => e.endDate >= spanStart && e.startDate <= spanEnd) : [];

  return (
    <div className="cas-theme">
      <Breadcrumbs
        items={[
          { label: "My classes", href: "/teacher" },
          { label: `${assignment.subject.name} — ${assignment.grade.name} ${assignment.section.name}` },
        ]}
      />
      <CasMasthead
        eyebrow={`Year plan · ${assignment.academicYear.name}`}
        title={`${assignment.subject.name} — ${assignment.grade.name} ${assignment.section.name}`}
        subtitle="Tap a unit to see its lessons. Dates come from the school calendar."
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <form action={redateFromCalendar}>
          <input type="hidden" name="assignmentId" value={assignment.id} />
          <button type="submit" className="btn btn-secondary">
            <RefreshCw size={18} strokeWidth={1.5} aria-hidden="true" /> Update dates
          </button>
        </form>
        {assignment.grade.examWeight > 0 && (
          <Link
            href={`/teacher/exams/${assignment.id}`}
            className="btn btn-secondary"
          >
            <ClipboardList size={18} strokeWidth={1.5} aria-hidden="true" /> Exam marks
          </Link>
        )}
      </div>

      {!curriculumSubject && (
        <p className="cas-notice warn mt-6">
          No curriculum has been loaded yet for {assignment.grade.name} — {assignment.subject.name}.
        </p>
      )}

      <div className="mt-6 space-y-6">
        {sections.map(({ term, plans: termPlans }) => {
          if (!term && termPlans.length === 0) return null;
          // Periods still to teach vs. calendar periods left before the exam.
          const available =
            term?.startDate && term.endDate
              ? remainingSlots(gradeOrder, { startDate: term.startDate, endDate: term.endDate }, calendar, today).length
              : null;
          const total = termPlans.reduce((n, p) => n + p.periods.length, 0);
          const needed = termPlans.reduce((n, p) => n + p.periods.filter((x) => x.status === "PLANNED").length, 0);
          const finished = term?.endDate ? term.endDate < today : false;
          const over = available !== null && needed > available;
          return (
            <section key={term?.id ?? "none"} className="cas-card overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[color:var(--cas-border-strong)] p-4">
                <div>
                  <h2 className="text-lg font-medium">
                    {term ? term.name : "Not placed in a term"}
                  </h2>
                  {term && (
                    <p className="text-sm text-[color:var(--cas-ink-dim)]">
                      Teaching: {dateRange(term.startDate, term.endDate)}
                      {term.examStart && <> · Exam: {dateRange(term.examStart, term.examEnd)}</>}
                    </p>
                  )}
                </div>
                {available !== null ? (
                  <span className={`cas-badge ${over ? "warn" : ""}`}>
                    {finished && needed === 0
                      ? "Teaching finished"
                      : `${needed} to teach · ${available} period${available === 1 ? "" : "s"} left before the exam`}
                  </span>
                ) : (
                  term && <span className="cas-badge">{total} periods · calendar not entered</span>
                )}
              </div>
              {over && (
                <p className="cas-notice warn rounded-none!">
                  {needed - available!} period{needed - available! === 1 ? "" : "s"} don&apos;t fit in the time left before
                  the exam — move a unit to another term, or mark periods you won&apos;t teach as skipped.
                </p>
              )}
              {termPlans.length === 0 ? (
                <p className="p-4 text-[15px] text-[color:var(--cas-ink-dim)]">No units in this term.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="cas-table cas-stack">
                    <thead>
                      <tr>
                        <th>Unit</th>
                        <th>Dates</th>
                        <th>Taught</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {termPlans.map((plan, index) => {
                        const unit = plan.curriculumUnit;
                        const dates = plan.periods.map((p) => p.scheduledDate).filter((d): d is Date => !!d);
                        const taught = plan.periods.filter((p) => p.status === "TAUGHT").length;
                        const undated = plan.periods.length - dates.length;
                        const next = plan.periods.find((p) => p.status === "PLANNED" && p.scheduledDate && p.scheduledDate >= today);
                        return (
                          <tr key={plan.id}>
                            <td className="md:w-2/5">
                              <Link
                                href={`/teacher/planning/${assignment.id}/${unit.id}`}
                                className="text-link inline-flex min-h-11 items-center text-base"
                              >
                                Unit {unit.order}: {unit.title}
                              </Link>
                              {next?.scheduledDate && (
                                <p className="text-sm text-[color:var(--cas-ink-dim)]">
                                  Next period: {formatSchoolDate(next.scheduledDate)}
                                </p>
                              )}
                            </td>
                            <td data-label="Dates">
                              <span>
                              {dates.length > 0 ? dateRange(dates[0], dates[dates.length - 1]) : "—"}
                              {dates.length > 0 && undated > 0 && (
                                <span className="block text-sm text-[color:var(--cas-warn)]">{undated} without a date</span>
                              )}
                              </span>
                            </td>
                            <td data-label="Taught">
                              <span>
                                {taught} of {plan.periods.length} periods
                                {unit.theoryPeriods != null && (
                                  <span className="block text-sm text-[color:var(--cas-ink-dim)]">
                                    {plan.periods.length === unit.theoryPeriods + (unit.practicalPeriods ?? 0)
                                      ? `${unit.theoryPeriods} theory, ${unit.practicalPeriods} practical`
                                      : `shortened from ${unit.theoryPeriods + (unit.practicalPeriods ?? 0)}`}
                                  </span>
                                )}
                              </span>
                            </td>
                            <td>
                              <details>
                                <summary className="inline-flex min-h-11 items-center text-sm text-[color:var(--cas-ink-dim)] hover:underline">
                                  Move unit
                                </summary>
                              <div className="flex flex-wrap items-center gap-2 pb-2">
                                <form action={moveUnitWithinTerm}>
                                  <input type="hidden" name="assignmentId" value={assignment.id} />
                                  <input type="hidden" name="planId" value={plan.id} />
                                  <input type="hidden" name="direction" value="up" />
                                  <button
                                    type="submit"
                                    disabled={index === 0}
                                    aria-label={`Move ${unit.title} earlier`}
                                    className="btn btn-secondary btn-icon"
                                  >
                                    <ArrowUp size={18} strokeWidth={1.5} aria-hidden="true" />
                                  </button>
                                </form>
                                <form action={moveUnitWithinTerm}>
                                  <input type="hidden" name="assignmentId" value={assignment.id} />
                                  <input type="hidden" name="planId" value={plan.id} />
                                  <input type="hidden" name="direction" value="down" />
                                  <button
                                    type="submit"
                                    disabled={index === termPlans.length - 1}
                                    aria-label={`Move ${unit.title} later`}
                                    className="btn btn-secondary btn-icon"
                                  >
                                    <ArrowDown size={18} strokeWidth={1.5} aria-hidden="true" />
                                  </button>
                                </form>
                                <form action={moveUnitToTerm} className="flex items-center gap-2">
                                  <input type="hidden" name="assignmentId" value={assignment.id} />
                                  <input type="hidden" name="planId" value={plan.id} />
                                  <select
                                    name="termId"
                                    defaultValue={plan.termId ?? ""}
                                    aria-label={`Term for ${unit.title}`}
                                    className="cas-text w-auto!"
                                  >
                                    {terms.map((t) => (
                                      <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                    <option value="">No term</option>
                                  </select>
                                  <button type="submit" className="btn btn-secondary">
                                    Move
                                  </button>
                                </form>
                              </div>
                              </details>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {unplannedUnits.length > 0 && (
        <section className="cas-card mt-6 p-4">
          <h2 className="text-lg font-medium">Units not in the plan yet</h2>
          <ul className="mt-3 space-y-2">
            {unplannedUnits.map((unit) => (
              <li key={unit.id} className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/teacher/planning/${assignment.id}/${unit.id}`} className="text-link inline-flex min-h-11 flex-wrap items-center gap-x-2">
                  Unit {unit.order}: {unit.title} <span className="text-sm font-normal text-[color:var(--cas-ink-dim)]">{unit._count.topics} periods</span>
                </Link>
                {terms.length > 0 && (
                  <form action={addUnitToTerm} className="flex items-center gap-2">
                    <input type="hidden" name="assignmentId" value={assignment.id} />
                    <input type="hidden" name="unitId" value={unit.id} />
                    <select name="termId" aria-label={`Term for ${unit.title}`} className="cas-text w-auto!">
                      {terms.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-secondary">
                      Add to plan
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {termEvents.length > 0 && (
        <section className="cas-card mt-6 overflow-hidden">
          <h2 className="border-b border-[color:var(--cas-border-strong)] p-4 text-lg font-medium">
            School calendar for {assignment.grade.name}
          </h2>
          <div className="overflow-x-auto">
            <table className="cas-table cas-stack">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date (B.S.)</th>
                  <th>Type</th>
                  <th>Classes</th>
                </tr>
              </thead>
              <tbody>
                {termEvents.map((e) => (
                  <tr key={e.id} className={e.endDate < today ? "opacity-60" : ""}>
                    <td className="font-medium">{e.title}</td>
                    <td data-label="Date">{e.bsLabel ?? dateRange(e.startDate, e.endDate)}</td>
                    <td data-label="Type">{KIND_LABEL[e.kind]}</td>
                    <td data-label="Classes">
                      {e.kind === "HOLIDAY" || e.kind === "EXAM" || e.noClass
                        ? e.startDate.getUTCDay() === 6 && e.startDate.getTime() === e.endDate.getTime()
                          ? "Saturday"
                          : "No regular class"
                        : "As normal"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
