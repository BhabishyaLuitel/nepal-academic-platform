import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Pencil } from "lucide-react";
import { PendingButton } from "@/components/ui/pending-button";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { SavedBanner } from "@/components/ui/saved-banner";
import { saveLessonPlan } from "./actions";
import { GenerateForm } from "./generate-form";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import type { LessonPlanContent } from "@/lib/lesson-plan";
import { formatSchoolDate } from "@/lib/school-calendar";

function TextAreaField({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: string[];
}) {
  return (
    <label className="block text-base font-medium">
      {label}
      <textarea
        name={name}
        defaultValue={defaultValue.join("\n")}
        rows={Math.min(8, Math.max(3, defaultValue.length))}
        className="cas-text mt-1 block"
      />
      <span className="text-sm font-normal text-[color:var(--cas-ink-faint)]">One item per line.</span>
    </label>
  );
}

/** One part of the lesson, as a teacher reads it in class. */
function LessonSection({ title, items, ordered = false }: { title: string; items: string[]; ordered?: boolean }) {
  if (items.length === 0) return null;
  const List = ordered ? "ol" : "ul";
  return (
    <section className="p-4 md:p-6">
      <h2 className="text-lg font-medium">{title}</h2>
      <List className={`mt-2 space-y-2 pl-5 text-base leading-7 ${ordered ? "list-decimal" : "list-disc"}`}>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </List>
    </section>
  );
}

export default async function LessonPlanPage(
  props: PageProps<"/teacher/lesson-plans/[periodId]"> & {
    searchParams: Promise<{ saved?: string; edit?: string }>;
  },
) {
  const { periodId } = await props.params;
  const { saved, edit } = await props.searchParams;
  const session = await auth();
  const teacherId = session!.user.id;

  const period = await prisma.planPeriod.findUnique({
    where: { id: periodId },
    include: {
      curriculumTopic: true,
      lessonPlan: true,
      academicPlan: {
        include: { subject: true, grade: true, section: true, teacher: true, curriculumUnit: true, term: true },
      },
    },
  });
  if (!period || period.academicPlan.teacherId !== teacherId) notFound();

  const assignment = await prisma.teacherAssignment.findFirst({
    where: {
      teacherId,
      subjectId: period.academicPlan.subjectId,
      gradeId: period.academicPlan.gradeId,
      sectionId: period.academicPlan.sectionId,
      academicYearId: period.academicPlan.academicYearId,
    },
  });

  const topicTitle = period.curriculumTopic?.title ?? period.customTopic ?? "Untitled period";
  const lessonPlan = period.lessonPlan;
  const rubric = (lessonPlan?.rubric ?? []) as LessonPlanContent["rubric"];
  const className = `${period.academicPlan.subject.name} — ${period.academicPlan.grade.name} ${period.academicPlan.section.name}`;

  return (
    <div>
      <Breadcrumbs
        items={[
          { label: "My classes", href: "/teacher" },
          ...(assignment ? [{ label: className, href: `/teacher/planning/${assignment.id}` }] : [{ label: className }]),
          ...(assignment
            ? [{ label: period.academicPlan.curriculumUnit.title, href: `/teacher/planning/${assignment.id}/${period.academicPlan.curriculumUnitId}` }]
            : []),
          { label: `Period ${period.periodNumber}: ${topicTitle}` },
        ]}
      />
      <CasMasthead
        eyebrow={className}
        title={topicTitle}
        subtitle={[
          `Unit ${period.academicPlan.curriculumUnit.order}: ${period.academicPlan.curriculumUnit.title}`,
          `Period ${period.periodNumber}${period.curriculumTopic?.kind ? ` (${period.curriculumTopic.kind === "Th" ? "theory" : "practical"})` : ""}`,
          period.scheduledDate ? formatSchoolDate(period.scheduledDate) : null,
          period.academicPlan.term?.name ?? null,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          lessonPlan && !edit ? (
            <Link href={`/teacher/lesson-plans/${periodId}?edit=1`} className="btn btn-secondary">
              <Pencil size={18} strokeWidth={1.5} aria-hidden="true" /> Change this lesson
            </Link>
          ) : undefined
        }
      />
      {saved && <SavedBanner message="Lesson plan saved" />}

      {!lessonPlan ? (
        <div className="cas-card mt-6 max-w-md p-4 md:p-6">
          <p className="text-base text-[color:var(--cas-ink-dim)]">
            No lesson plan yet for this period. AI can write a first version, then you can change it
            to fit your class.
          </p>
          <div className="mt-4">
            <GenerateForm periodId={periodId} label="Write it with AI" pendingLabel="Writing..." />
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {!lessonPlan.editedByTeacher &&
            (lessonPlan.aiRawResponse == null ? (
              <p className="cas-notice">
                Prepared from the school&apos;s curriculum. Adjust it to your class before teaching.
              </p>
            ) : (
              <p className="cas-notice warn">
                Written by AI. Read it through and correct it before teaching.
              </p>
            ))}

          {edit ? (
          <form action={saveLessonPlan} className="cas-card space-y-6 p-4 pb-0 md:p-6">
            <input type="hidden" name="periodId" value={periodId} />
            <TextAreaField
              label="Learning objectives"
              name="objectives"
              defaultValue={lessonPlan.objectives as string[]}
            />
            <TextAreaField
              label="Teaching activities"
              name="activities"
              defaultValue={lessonPlan.activities as string[]}
            />
            <TextAreaField
              label="Teaching methods"
              name="teachingMethods"
              defaultValue={lessonPlan.teachingMethods as string[]}
            />
            <TextAreaField
              label="Materials needed"
              name="materials"
              defaultValue={lessonPlan.materials as string[]}
            />
            <TextAreaField
              label="Discussion questions"
              name="discussionQuestions"
              defaultValue={lessonPlan.discussionQuestions as string[]}
            />
            <TextAreaField
              label="Practice activities"
              name="practiceActivities"
              defaultValue={lessonPlan.practiceActivities as string[]}
            />
            <label className="block text-base font-medium">
              Homework
              <textarea
                name="homework"
                defaultValue={lessonPlan.homework ?? ""}
                rows={2}
                className="cas-text mt-1 block"
              />
            </label>
            <TextAreaField
              label="Assessment activities"
              name="assessmentActivities"
              defaultValue={lessonPlan.assessmentActivities as string[]}
            />
            <TextAreaField
              label="Expected learning evidence"
              name="expectedEvidence"
              defaultValue={lessonPlan.expectedEvidence as string[]}
            />

            <div className="save-bar">
              <Link href={`/teacher/lesson-plans/${periodId}`} className="btn btn-secondary">
                Cancel
              </Link>
              <PendingButton pendingLabel="Saving...">Save lesson</PendingButton>
            </div>
          </form>
          ) : (
            <div className="cas-card divide-y divide-[color:var(--cas-border)]">
              <LessonSection title="Learning objectives" items={lessonPlan.objectives as string[]} />
              <LessonSection title="Materials needed" items={lessonPlan.materials as string[]} />
              <LessonSection title="Teaching activities" items={lessonPlan.activities as string[]} ordered />
              <LessonSection title="Teaching methods" items={lessonPlan.teachingMethods as string[]} />
              <LessonSection title="Discussion questions" items={lessonPlan.discussionQuestions as string[]} />
              <LessonSection title="Practice activities" items={lessonPlan.practiceActivities as string[]} />
              <LessonSection title="Homework" items={lessonPlan.homework ? [lessonPlan.homework] : []} />
              <LessonSection title="Assessment activities" items={lessonPlan.assessmentActivities as string[]} />
              <LessonSection title="Expected learning evidence" items={lessonPlan.expectedEvidence as string[]} />
            </div>
          )}

          {!edit && rubric.length > 0 && (
            <section className="cas-card p-4 md:p-6">
              <h2 className="text-lg font-medium">Rubric</h2>
              <p className="mt-1 text-[15px] text-[color:var(--cas-ink-dim)]">
                How to judge this lesson&apos;s main skill on the 1–4 scale
              </p>
              <div className="mt-4 space-y-6">
                {rubric.map((row, index) => (
                  <div key={index}>
                    <h3 className="text-base font-medium">{row.criterion}</h3>
                    <ul className="mt-2 space-y-2 text-[15px] leading-6 text-[color:var(--cas-ink-dim)]">
                      {row.levels.map((level, levelIndex) => (
                        <li key={levelIndex}>
                          <span className="font-medium text-[color:var(--cas-ink)]">{level.label}:</span>{" "}
                          {level.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}

          {!edit && (
            <section>
              <h2 className="text-base font-medium">Want a different lesson?</h2>
              <p className="mt-1 mb-3 text-[15px] text-[color:var(--cas-ink-dim)]">
                AI writes a new lesson and rubric. They replace the ones above.
              </p>
              <GenerateForm periodId={periodId} label="Write a new one with AI" pendingLabel="Writing..." secondary />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
