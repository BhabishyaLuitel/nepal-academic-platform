import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { PendingButton } from "@/components/ui/pending-button";
import { SavedBanner } from "@/components/ui/saved-banner";
import { formatSchoolDate } from "@/lib/school-calendar";
import { saveExamMarks } from "./actions";

export default async function ExamMarksPage(
  props: PageProps<"/teacher/exams/[assignmentId]"> & { searchParams: Promise<{ term?: string; saved?: string }> },
) {
  const { assignmentId } = await props.params;
  const { term: termParam, saved } = await props.searchParams;
  const session = await auth();

  const assignment = await prisma.teacherAssignment.findFirst({
    where: { id: assignmentId, teacherId: session!.user.id },
    include: { subject: true, grade: true, section: true, academicYear: true },
  });
  if (!assignment) notFound();

  const className = `${assignment.subject.name} — ${assignment.grade.name} ${assignment.section.name}`;
  const breadcrumbs = (
    <Breadcrumbs
      items={[
        { label: "My classes", href: "/teacher" },
        { label: className, href: `/teacher/planning/${assignment.id}` },
        { label: "Exam marks" },
      ]}
    />
  );

  if (assignment.grade.examWeight === 0) {
    return (
      <div className="cas-theme">
        {breadcrumbs}
        <CasMasthead eyebrow={className} title="Exam marks" />
        <p className="cas-notice mt-6">
          {assignment.grade.name} is assessed through continuous assessment only, so there are no terminal exam marks
          to enter. An administrator can change this under Grades &amp; Sections.
        </p>
      </div>
    );
  }

  const terms = (
    await prisma.term.findMany({ where: { academicYearId: assignment.academicYearId }, orderBy: { order: "asc" } })
  ).filter((t) => t.examStart);
  const term = terms.find((t) => t.id === termParam) ?? terms[0];

  const students = (await prisma.student.findMany({ where: { sectionId: assignment.sectionId } })).sort(
    (a, b) => Number(a.rollNumber) - Number(b.rollNumber),
  );
  const scores = term
    ? await prisma.examScore.findMany({ where: { subjectId: assignment.subjectId, termId: term.id, studentId: { in: students.map((s) => s.id) } } })
    : [];
  const scoreByStudent = new Map(scores.map((s) => [s.studentId, s]));
  const fullMarks = scores[0]?.fullMarks ?? 50;

  return (
    <div className="cas-theme">
      {breadcrumbs}
      <CasMasthead
        eyebrow={className}
        title="Exam marks"
        subtitle={`Exam marks count ${assignment.grade.examWeight}% of the subject result; continuous assessment counts ${100 - assignment.grade.examWeight}%.`}
      />
      {saved && <SavedBanner message="Exam marks saved" />}

      <nav aria-label="Terms" className="mt-6 flex flex-wrap gap-2">
        {terms.map((t) => (
          <Link
            key={t.id}
            href={`/teacher/exams/${assignment.id}?term=${t.id}`}
            aria-current={t.id === term?.id ? "page" : undefined}
            className="chip"
          >
            {t.name}
          </Link>
        ))}
      </nav>

      {!term ? (
        <p className="cas-notice mt-6">No terms with exam dates have been entered.</p>
      ) : students.length === 0 ? (
        <p className="cas-notice mt-6">
          No students are enrolled in {assignment.grade.name} {assignment.section.name} yet. An administrator can add them
          under Students.
        </p>
      ) : (
        <form action={saveExamMarks} className="mt-6 md:max-w-2xl">
          <input type="hidden" name="assignmentId" value={assignment.id} />
          <input type="hidden" name="termId" value={term.id} />
          <div className="cas-card">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[color:var(--cas-border-strong)] p-4">
            <p className="text-[15px] text-[color:var(--cas-ink-dim)]">
              {term.name} examination
              {term.examStart && <> · {formatSchoolDate(term.examStart, { weekday: false })} – {formatSchoolDate(term.examEnd, { weekday: false })}</>}
            </p>
            <label className="flex items-center gap-2 text-[15px] font-medium">
              Full marks{" "}
              <input
                type="number"
                name="fullMarks"
                min={1}
                step="any"
                defaultValue={fullMarks}
                className="cas-text w-24!"
              />
            </label>
          </div>
          <table className="cas-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Marks</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td className="text-base font-medium">
                    <span className="mr-2 font-normal text-[color:var(--cas-ink-faint)]">{student.rollNumber}</span>
                    {student.name}
                  </td>
                  <td className="w-28">
                    <input
                      type="number"
                      inputMode="decimal"
                      name={`marks_${student.id}`}
                      min={0}
                      step="any"
                      defaultValue={scoreByStudent.get(student.id)?.marks ?? ""}
                      aria-label={`Marks for ${student.name}`}
                      className="cas-text w-24!"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <div className="save-bar">
            <span>
              {scores.filter((s) => s.marks != null).length} of {students.length} students entered
            </span>
            <PendingButton pendingLabel="Saving...">Save marks</PendingButton>
          </div>
        </form>
      )}
    </div>
  );
}
