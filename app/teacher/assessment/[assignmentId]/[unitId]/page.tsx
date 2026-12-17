import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeUnitResult } from "@/lib/grading";
import { PendingButton } from "@/components/ui/pending-button";
import { MarkBoxes } from "@/components/ui/mark-boxes";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { SavedBanner } from "@/components/ui/saved-banner";
import { CasGuide } from "@/components/assessment/cas-guide";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { saveRegularScores } from "./actions";

export default async function UnitAssessmentPage(
  props: PageProps<"/teacher/assessment/[assignmentId]/[unitId]"> & {
    searchParams: Promise<{ saved?: string }>;
  },
) {
  const { assignmentId, unitId } = await props.params;
  const { saved } = await props.searchParams;
  const session = await auth();
  const teacherId = session!.user.id;

  const assignment = await prisma.teacherAssignment.findFirst({
    where: { id: assignmentId, teacherId },
    include: { subject: true, grade: true, section: true },
  });
  if (!assignment) notFound();

  const unit = await prisma.curriculumUnit.findUnique({ where: { id: unitId } });
  if (!unit) notFound();

  const [studentsRaw, achievements] = await Promise.all([
    prisma.student.findMany({
      where: { sectionId: assignment.sectionId },
    }),
    prisma.learningAchievement.findMany({
      where: { curriculumUnitId: unitId },
      include: { skillArea: true },
      orderBy: { skillArea: { order: "asc" } },
    }),
  ]);
  const students = studentsRaw.sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber));

  const scores = await prisma.assessmentScore.findMany({
    where: {
      studentId: { in: students.map((s) => s.id) },
      learningAchievementId: { in: achievements.map((a) => a.id) },
    },
  });
  const scoreByKey = new Map(scores.map((s) => [`${s.studentId}__${s.learningAchievementId}`, s]));

  const markedCount = new Set(scores.filter((s) => s.regularScore != null).map((s) => s.studentId)).size;
  const className = `${assignment.grade.name} ${assignment.section.name}`;

  return (
    <div className="cas-theme">
      <Breadcrumbs
        items={[
          { label: "Marks", href: "/teacher/assessment" },
          {
            label: `${assignment.subject.name} — ${className}`,
            href: `/teacher/assessment/${assignmentId}`,
          },
          { label: unit.title },
        ]}
      />
      <CasMasthead
        title={unit.title}
        subtitle="Tap a mark from 1 to 4 for each skill, then save."
        actions={
          <>
            <CasGuide />
            <Link href={`/teacher/assessment/${assignmentId}/${unitId}/rubrics`} className="btn btn-secondary">
              Rubrics for this unit
            </Link>
          </>
        }
      />
      {saved && <SavedBanner message="Marks saved" />}

      {students.length === 0 ? (
        <p className="cas-notice mt-6">No students in this class yet.</p>
      ) : (
        <form action={saveRegularScores} className="mt-6">
          <input type="hidden" name="assignmentId" value={assignmentId} />
          <input type="hidden" name="unitId" value={unitId} />

          {/* On a phone every row becomes a student block with the skills stacked,
              so nothing has to be scrolled sideways (see .cas-stack). */}
          <div className="cas-card md:overflow-x-auto">
            <table className="cas-table cas-stack">
              <thead>
                <tr>
                  <th>Student</th>
                  {achievements.map((a) => (
                    <th key={a.id} title={a.description}>
                      {a.skillArea.name}
                    </th>
                  ))}
                  <th>Result</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const studentScores = achievements.map(
                    (a) => scoreByKey.get(`${student.id}__${a.id}`) ?? null,
                  );
                  const result = computeUnitResult(
                    studentScores.map((s) => ({
                      regularScore: s?.regularScore ?? null,
                      remedialScore: s?.remedialScore ?? null,
                    })),
                  );
                  const hasAnyScore = studentScores.some((s) => s?.regularScore != null);

                  return (
                    <tr key={student.id}>
                      <td className="text-base font-medium">
                        <span className="mr-2 font-normal text-[color:var(--cas-ink-faint)]">
                          {student.rollNumber}
                        </span>
                        {student.name}
                      </td>
                      {achievements.map((a, i) => {
                        const existing = studentScores[i];
                        return (
                          <td key={a.id} data-label={a.skillArea.name} className="wide">
                            <MarkBoxes
                              // A new key after saving makes the boxes pick up the stored mark.
                              key={existing?.updatedAt.getTime() ?? "new"}
                              name={`score_${student.id}__${a.id}`}
                              defaultValue={existing?.regularScore}
                              label={`${a.skillArea.name}, ${student.name}`}
                              keepSaved
                            />
                          </td>
                        );
                      })}
                      <td data-label="Result">
                        {hasAnyScore ? (
                          <span className="font-medium">
                            {result.percentage.toFixed(0)}% ({result.grade})
                          </span>
                        ) : (
                          <span className="text-[color:var(--cas-ink-faint)]">Not marked yet</span>
                        )}
                      </td>
                      <td>
                        <Link
                          href={`/teacher/assessment/${assignmentId}/${unitId}/${student.id}`}
                          className="text-link inline-flex min-h-11 items-center"
                        >
                          Full record
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="save-bar">
            <span>
              {markedCount} of {students.length} students marked
            </span>
            <PendingButton pendingLabel="Saving...">Save marks</PendingButton>
          </div>
        </form>
      )}
    </div>
  );
}
