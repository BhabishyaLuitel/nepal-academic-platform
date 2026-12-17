import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeUnitResult, ACHIEVEMENT_LEVELS, GRADE_SCALE } from "@/lib/grading";
import { PendingButton } from "@/components/ui/pending-button";
import { MarkBoxes } from "@/components/ui/mark-boxes";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { SavedBanner } from "@/components/ui/saved-banner";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { CasTabs } from "@/components/assessment/cas-tabs";
import { RubricScorer } from "@/components/assessment/rubric-scorer";
import { CasGuide } from "@/components/assessment/cas-guide";
import { LedgerPhotoPanel } from "@/components/assessment/ledger-photo-panel";
import { saveStudentAssessment, saveRubricScores } from "../actions";

function toDateInputValue(date: Date | null): string {
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

export default async function StudentAssessmentPage(
  props: PageProps<"/teacher/assessment/[assignmentId]/[unitId]/[studentId]"> & {
    searchParams: Promise<{ saved?: string; scanned?: string }>;
  },
) {
  const { assignmentId, unitId, studentId } = await props.params;
  const { saved, scanned } = await props.searchParams;
  const session = await auth();
  const teacherId = session!.user.id;

  const assignment = await prisma.teacherAssignment.findFirst({
    where: { id: assignmentId, teacherId },
    include: { subject: true, grade: true, section: true },
  });
  if (!assignment) notFound();

  const school = await prisma.school.findUnique({ where: { id: session!.user.schoolId } });

  const [unit, student] = await Promise.all([
    prisma.curriculumUnit.findUnique({ where: { id: unitId } }),
    prisma.student.findFirst({ where: { id: studentId, sectionId: assignment.sectionId } }),
  ]);
  if (!unit || !student) notFound();

  const achievements = await prisma.learningAchievement.findMany({
    where: { curriculumUnitId: unitId },
    include: { skillArea: true },
    orderBy: { skillArea: { order: "asc" } },
  });

  const scores = await prisma.assessmentScore.findMany({
    where: { studentId, learningAchievementId: { in: achievements.map((a) => a.id) } },
  });
  const scoreByAchievement = new Map(scores.map((s) => [s.learningAchievementId, s]));

  const result = computeUnitResult(
    achievements.map((a) => {
      const s = scoreByAchievement.get(a.id);
      return { regularScore: s?.regularScore ?? null, remedialScore: s?.remedialScore ?? null };
    }),
  );

  const rubrics = await prisma.rubric.findMany({
    where: {
      curriculumSubjectId: unit.curriculumSubjectId,
      OR: [{ curriculumUnitId: null }, { curriculumUnitId: unitId }],
    },
    include: { criteria: { orderBy: { order: "asc" } } },
    orderBy: [{ curriculumUnitId: "asc" }, { order: "asc" }],
  });
  const rubricCriterionIds = rubrics.flatMap((r) => r.criteria.map((c) => c.id));
  const rubricScores = rubricCriterionIds.length
    ? await prisma.rubricScore.findMany({
        where: { studentId, rubricCriterionId: { in: rubricCriterionIds } },
      })
    : [];
  const rubricScoreByCriterion = Object.fromEntries(
    rubricScores.map((s) => [s.rubricCriterionId, s.level]),
  );

  const ledgerPhoto = await prisma.ledgerPhoto.findUnique({
    where: { studentId_curriculumUnitId: { studentId, curriculumUnitId: unitId } },
  });
  const ledgerPhotoDataUrl = ledgerPhoto
    ? `data:${ledgerPhoto.mimeType};base64,${Buffer.from(ledgerPhoto.imageData).toString("base64")}`
    : null;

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
          { label: unit.title, href: `/teacher/assessment/${assignmentId}/${unitId}` },
          { label: student.name },
        ]}
      />
      <CasMasthead
        eyebrow={`${assignment.subject.name} · ${unit.title}`}
        title={student.name}
        identity={[
          { label: "School", value: school?.name ?? "—" },
          { label: "Class", value: className },
          { label: "Roll no.", value: student.rollNumber },
        ]}
        actions={<CasGuide />}
      />
      {saved && <SavedBanner message="Marks saved" />}
      {scanned && (
          <SavedBanner
            message={
              scanned === "photo-only"
                ? "Photo saved. This unit has no learning achievements set up, so nothing could be auto-filled."
                : scanned === "failed"
                  ? "Photo saved, but automatic reading failed — please enter scores manually below."
                  : scanned === "0"
                    ? "Photo saved, but no scores could be confidently read — please enter them manually below."
                    : `Photo saved and ${scanned} score${scanned === "1" ? "" : "s"} filled in below — please check against the photo before saving.`
            }
          />
      )}

      <CasTabs
        tabs={[
          {
            label: "Record",
            content: (
              <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <form action={saveStudentAssessment}>
                <input type="hidden" name="assignmentId" value={assignmentId} />
                <input type="hidden" name="unitId" value={unitId} />
                <input type="hidden" name="studentId" value={studentId} />

                <div className="cas-card md:overflow-x-auto">
                  <table className="cas-table cas-stack">
                    <thead>
                      <tr>
                        <th>Skill</th>
                        <th>Regular evaluation</th>
                        <th>Evaluation after support</th>
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {achievements.map((a, i) => {
                        const s = scoreByAchievement.get(a.id);
                        // Server Actions patch the page in place rather than remounting it, so
                        // uncontrolled fields (defaultValue) won't pick up a new saved value
                        // unless their key changes. Keying on updatedAt forces a remount when
                        // the row changes.
                        const versionKey = s ? s.updatedAt.getTime() : "new";
                        return (
                          <tr key={a.id}>
                            <td className="align-top md:min-w-64">
                              <p className="text-base font-medium">
                                {i + 1}. {a.skillArea.name}
                              </p>
                              <p className="mt-1 text-[color:var(--cas-ink-dim)]">{a.description}</p>
                            </td>
                            <td data-label="Regular evaluation" className="wide align-top" key={`regular-${a.id}-${versionKey}`}>
                              <div className="flex max-w-80 flex-col gap-2">
                                <MarkBoxes
                                  name={`regular_${a.id}`}
                                  defaultValue={s?.regularScore}
                                  label={`Regular evaluation, ${a.skillArea.name}`}
                                />
                                <input
                                  type="date"
                                  name={`regularDate_${a.id}`}
                                  aria-label={`Date of regular evaluation, ${a.skillArea.name}`}
                                  defaultValue={toDateInputValue(s?.regularDate ?? null)}
                                  className="cas-date"
                                />
                              </div>
                            </td>
                            <td data-label="Evaluation after support" className="wide align-top" key={`remedial-${a.id}-${versionKey}`}>
                              <div className="flex max-w-80 flex-col gap-2">
                                <MarkBoxes
                                  name={`remedial_${a.id}`}
                                  defaultValue={s?.remedialScore}
                                  label={`Evaluation after support, ${a.skillArea.name}`}
                                />
                                <input
                                  type="date"
                                  name={`remedialDate_${a.id}`}
                                  aria-label={`Date of evaluation after support, ${a.skillArea.name}`}
                                  defaultValue={toDateInputValue(s?.remedialDate ?? null)}
                                  className="cas-date"
                                />
                              </div>
                            </td>
                            <td data-label="Remarks" className="wide align-top md:min-w-40" key={`remark-${a.id}-${versionKey}`}>
                              <input
                                type="text"
                                name={`remark_${a.id}`}
                                aria-label={`Remarks, ${a.skillArea.name}`}
                                defaultValue={s?.remark ?? ""}
                                className="cas-text"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="save-bar">
                  <span>
                    <span className="cas-readout">
                      {result.sum} / {result.totalPossible}
                    </span>{" "}
                    · {result.percentage.toFixed(1)}% ·{" "}
                    <span className="cas-readout grade">
                      {result.grade} (GPA {result.gpa})
                    </span>
                  </span>
                  <PendingButton pendingLabel="Saving...">Save marks</PendingButton>
                </div>
              </form>

              <LedgerPhotoPanel
                assignmentId={assignmentId}
                unitId={unitId}
                studentId={studentId}
                photoDataUrl={ledgerPhotoDataUrl}
              />
              </div>
            ),
          },
          {
            label: "Rubrics",
            content:
              rubrics.length === 0 ? (
                <div className="cas-notice">
                  Rubric-based grading isn&apos;t set up for {assignment.subject.name} yet — this
                  subject only has the achievement scale (1–4) shown in the Record and
                  Grades guide tabs so far.
                </div>
              ) : (
                <form action={saveRubricScores}>
                  <input type="hidden" name="assignmentId" value={assignmentId} />
                  <input type="hidden" name="unitId" value={unitId} />
                  <input type="hidden" name="studentId" value={studentId} />
                  <RubricScorer rubrics={rubrics} initialScores={rubricScoreByCriterion} />
                  <div className="save-bar">
                    <span>Tap the level that fits the student best</span>
                    <PendingButton pendingLabel="Saving...">Save rubrics</PendingButton>
                  </div>
                </form>
              ),
          },
          {
            label: "Grades guide",
            content: (
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="cas-label mb-2">Achievement level (1–4)</h3>
                  <table className="cas-table cas-card">
                    <thead>
                      <tr>
                        <th>Level</th>
                        <th>Rating</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ACHIEVEMENT_LEVELS.slice()
                        .reverse()
                        .map((l) => (
                          <tr key={l.level}>
                            <td>{l.level}</td>
                            <td>{l.label}</td>
                            <td>{l.description}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <h3 className="cas-label mb-2">Percentage to grade</h3>
                  <table className="cas-table cas-card">
                    <thead>
                      <tr>
                        <th>Achievement %</th>
                        <th>GPA</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {GRADE_SCALE.map((row) => (
                        <tr key={row.grade}>
                          <td>{row.min}% and above</td>
                          <td>{row.gpa}</td>
                          <td className="cas-grade-letter">{row.grade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
