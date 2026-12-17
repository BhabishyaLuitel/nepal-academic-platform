import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { formatSchoolDate, todayUTC } from "@/lib/school-calendar";

export default async function TeacherHomePage() {
  const session = await auth();
  const teacherId = session!.user.id;
  const today = todayUTC();

  const [assignments, upcoming] = await Promise.all([
    prisma.teacherAssignment.findMany({
      where: { teacherId },
      include: { subject: true, grade: true, section: true, academicYear: true },
      orderBy: { grade: { order: "asc" } },
    }),
    prisma.planPeriod.findMany({
      where: { status: "PLANNED", scheduledDate: { gte: today }, academicPlan: { teacherId } },
      orderBy: [{ scheduledDate: "asc" }, { periodNumber: "asc" }],
      select: {
        id: true,
        scheduledDate: true,
        customTopic: true,
        curriculumTopic: { select: { title: true } },
        academicPlan: {
          select: {
            sectionId: true,
            subjectId: true,
            academicYearId: true,
            curriculumUnit: { select: { order: true, title: true } },
          },
        },
      },
    }),
  ]);

  // The first period still to teach in each class.
  const classKey = (c: { sectionId: string; subjectId: string; academicYearId: string }) =>
    `${c.sectionId}:${c.subjectId}:${c.academicYearId}`;
  const nextByClass = new Map<string, (typeof upcoming)[number]>();
  for (const period of upcoming) {
    const key = classKey(period.academicPlan);
    if (!nextByClass.has(key)) nextByClass.set(key, period);
  }

  // Classes with a lesson coming up first, soonest at the top; the rest as a short list.
  const withNext = assignments
    .flatMap((assignment) => {
      const next = nextByClass.get(classKey(assignment));
      return next ? [{ assignment, next }] : [];
    })
    .sort((a, b) => a.next.scheduledDate!.getTime() - b.next.scheduledDate!.getTime());
  const others = assignments.filter((assignment) => !nextByClass.has(classKey(assignment)));

  return (
    <div>
      <CasMasthead title="My classes" subtitle={formatSchoolDate(today)} />

      {withNext.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-medium">Next lessons</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {withNext.map(({ assignment, next }) => {
              const isToday = next.scheduledDate!.getTime() === today.getTime();
              return (
                <article key={assignment.id} className="cas-card flex flex-col p-4 md:p-5">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-[15px] text-[color:var(--cas-ink-dim)]">
                      {assignment.grade.name} {assignment.section.name} · {assignment.subject.name}
                    </p>
                    {isToday ? (
                      <span className="cas-badge today shrink-0">Today</span>
                    ) : (
                      <span className="shrink-0 text-[15px] text-[color:var(--cas-ink-dim)]">
                        {formatSchoolDate(next.scheduledDate).replace(/ \(.*/, "")}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-lg font-medium">
                    {next.curriculumTopic?.title ?? next.customTopic ?? "Untitled period"}
                  </h3>
                  <p className="mt-1 flex-1 text-[15px] text-[color:var(--cas-ink-dim)]">
                    Unit {next.academicPlan.curriculumUnit.order}: {next.academicPlan.curriculumUnit.title}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link
                      href={`/teacher/lesson-plans/${next.id}`}
                      className={`btn ${isToday ? "btn-primary" : "btn-secondary"}`}
                    >
                      Open lesson
                    </Link>
                    <Link href={`/teacher/assessment/${assignment.id}`} className="btn btn-secondary">
                      Enter marks
                    </Link>
                  </div>
                  <Link
                    href={`/teacher/planning/${assignment.id}`}
                    className="text-link -mb-2 inline-flex min-h-11 items-center self-start text-[15px]"
                  >
                    See the year plan
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-medium">{withNext.length > 0 ? "Other classes" : "All classes"}</h2>
          <ul className="cas-card divide-y divide-[color:var(--cas-border)]">
            {others.map((assignment) => (
              <li key={assignment.id} className="flex items-center justify-between gap-3 py-2 pr-2 pl-4">
                <div className="min-w-0">
                  <p className="text-base font-medium">
                    {assignment.grade.name} {assignment.section.name}
                  </p>
                  <p className="text-sm text-[color:var(--cas-ink-dim)]">{assignment.subject.name}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Link
                    href={`/teacher/planning/${assignment.id}`}
                    aria-label={`Plan ${assignment.grade.name} ${assignment.section.name} ${assignment.subject.name}`}
                    className="btn btn-secondary"
                  >
                    Plan
                  </Link>
                  <Link
                    href={`/teacher/assessment/${assignment.id}`}
                    aria-label={`Marks for ${assignment.grade.name} ${assignment.section.name} ${assignment.subject.name}`}
                    className="btn btn-secondary"
                  >
                    Marks
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {assignments.length === 0 && (
        <p className="cas-notice mt-6">
          No classes assigned yet. Ask your school admin to assign you a subject and class.
        </p>
      )}
    </div>
  );
}
