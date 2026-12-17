import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SubmitButton } from "@/components/ui/form";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { formatSchoolDate, todayUTC } from "@/lib/school-calendar";
import { createAcademicPlan, setPeriodStatus } from "./actions";

const STATUS_LABEL = { PLANNED: "Planned", TAUGHT: "Taught", SKIPPED: "Skipped" } as const;

export default async function UnitPlanningPage(
  props: PageProps<"/teacher/planning/[assignmentId]/[unitId]">,
) {
  const { assignmentId, unitId } = await props.params;
  const session = await auth();
  const teacherId = session!.user.id;

  const assignment = await prisma.teacherAssignment.findFirst({
    where: { id: assignmentId, teacherId },
    include: { subject: true, grade: true, section: true },
  });
  if (!assignment) notFound();

  const unit = await prisma.curriculumUnit.findUnique({
    where: { id: unitId },
    include: { learningOutcomes: { orderBy: { code: "asc" } } },
  });
  if (!unit) notFound();

  const plan = await prisma.academicPlan.findFirst({
    where: {
      sectionId: assignment.sectionId,
      subjectId: assignment.subjectId,
      curriculumUnitId: unitId,
      academicYearId: assignment.academicYearId,
    },
    include: {
      term: true,
      periods: {
        orderBy: { periodNumber: "asc" },
        include: { curriculumTopic: true, lessonPlan: { select: { id: true } } },
      },
    },
  });
  const today = todayUTC();

  return (
    <div className="cas-theme">
      <Breadcrumbs
        items={[
          { label: "My classes", href: "/teacher" },
          {
            label: `${assignment.subject.name} — ${assignment.grade.name} ${assignment.section.name}`,
            href: `/teacher/planning/${assignmentId}`,
          },
          { label: unit.title },
        ]}
      />
      <CasMasthead
        eyebrow={plan?.term ? `Unit plan · ${plan.term.name}` : "Unit plan"}
        title={`Unit ${unit.order}: ${unit.title}`}
        subtitle={[
          unit.theoryPeriods != null ? `${unit.theoryPeriods} theory + ${unit.practicalPeriods} practical periods` : null,
          plan && unit.theoryPeriods != null && plan.periods.length !== unit.theoryPeriods + (unit.practicalPeriods ?? 0)
            ? `this year: ${plan.periods.length} periods (shortened)`
            : null,
          unit.product ? `Students make: ${unit.product}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      {unit.learningOutcomes.length > 0 && (
        <details className="cas-card mt-6 px-4">
          <summary className="flex min-h-12 items-center text-base font-medium">
            Learning outcomes ({unit.learningOutcomes.length})
          </summary>
          <ul className="space-y-2 pb-4 text-[15px] text-[color:var(--cas-ink-dim)]">
            {unit.learningOutcomes.map((o) => (
              <li key={o.id}>
                {o.code && <span className="mr-2 font-medium text-[color:var(--cas-ink)]">{o.code}</span>}
                {o.description}
              </li>
            ))}
          </ul>
        </details>
      )}

      {!plan ? (
        <div className="cas-card mt-6 max-w-md p-4 md:p-6">
          <p className="text-[15px] text-[color:var(--cas-ink-dim)]">
            No period plan yet for this unit. Create one to get a default period-by-period
            breakdown you can adjust, then place it in a term from the year plan.
          </p>
          <form action={createAcademicPlan} className="mt-4">
            <input type="hidden" name="assignmentId" value={assignmentId} />
            <input type="hidden" name="unitId" value={unitId} />
            <SubmitButton>Create period plan</SubmitButton>
          </form>
        </div>
      ) : (
        <div className="cas-card mt-6 overflow-hidden">
          <table className="cas-table cas-stack">
            <thead>
              <tr>
                <th>Lesson</th>
                <th>Date</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {plan.periods.map((period) => {
                const isPast = period.scheduledDate && period.scheduledDate < today;
                const isToday = period.scheduledDate && period.scheduledDate.getTime() === today.getTime();
                return (
                  <tr key={period.id} className={isToday ? "bg-[color:var(--cas-accent-soft)]" : ""}>
                    <td className="md:w-1/2">
                      <span className="text-base font-medium">
                        {period.periodNumber}. {period.curriculumTopic?.title ?? period.customTopic ?? "No topic yet"}
                      </span>
                      {period.curriculumTopic?.kind && (
                        <span className="block text-sm text-[color:var(--cas-ink-dim)]">
                          {period.curriculumTopic.kind === "Th" ? "Theory" : "Practical"}
                        </span>
                      )}
                    </td>
                    <td data-label="Date" className={isPast ? "text-[color:var(--cas-ink-dim)]" : ""}>
                      <span>
                        {period.scheduledDate ? formatSchoolDate(period.scheduledDate) : "Not set"}
                        {isToday && <span className="cas-badge today ml-2">Today</span>}
                      </span>
                    </td>
                    <td data-label="Status">{STATUS_LABEL[period.status]}</td>
                    <td>
                      <div className="flex gap-2 pt-2 md:justify-end md:pt-0">
                        <Link
                          href={`/teacher/lesson-plans/${period.id}`}
                          className={`btn flex-1 whitespace-nowrap md:flex-none ${isToday ? "btn-primary" : "btn-secondary"}`}
                        >
                          {period.lessonPlan ? "Open lesson" : "Make lesson"}
                        </Link>
                        <form action={setPeriodStatus} className="flex flex-1 md:flex-none">
                          <input type="hidden" name="periodId" value={period.id} />
                          <input
                            type="hidden"
                            name="status"
                            value={period.status === "TAUGHT" ? "PLANNED" : "TAUGHT"}
                          />
                          <button type="submit" className="btn btn-secondary w-full whitespace-nowrap md:w-32">
                            {period.status === "TAUGHT" ? "Not taught" : "Mark taught"}
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
