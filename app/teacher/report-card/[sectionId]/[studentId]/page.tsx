import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { computeSubjectResult, computeReportCard, percentageToGrade, type SubjectReportRow } from "@/lib/grading";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { CasMasthead } from "@/components/assessment/cas-masthead";

export default async function ReportCardPage(
  props: PageProps<"/teacher/report-card/[sectionId]/[studentId]">,
) {
  const { sectionId, studentId } = await props.params;
  const session = await auth();
  const teacherId = session!.user.id;
  const schoolId = session!.user.schoolId;

  const assignment = await prisma.teacherAssignment.findFirst({
    where: { sectionId, teacherId },
    include: { grade: true, section: true },
  });
  if (!assignment) notFound();

  const [school, student, activeYear] = await Promise.all([
    prisma.school.findUnique({ where: { id: schoolId } }),
    prisma.student.findFirst({ where: { id: studentId, sectionId } }),
    prisma.academicYear.findFirst({ where: { schoolId, isActive: true } }),
  ]);
  if (!student) notFound();

  // Every subject taught in this section (across all teachers), for the
  // active academic year, is one row on the report card.
  const sectionAssignments = activeYear
    ? await prisma.teacherAssignment.findMany({
        where: { sectionId, academicYearId: activeYear.id },
        include: { subject: true },
        orderBy: { subject: { name: "asc" } },
      })
    : [];

  // Share of each subject's result that comes from terminal exams (0 for
  // Grades 1–5, which are CAS only).
  const examWeight = assignment.grade.examWeight;
  type Row = SubjectReportRow & { casPercent: number | null; examPercent: number | null; assessed: number; total: number };
  const subjectRows: Row[] = [];
  for (const sa of sectionAssignments) {
    const curriculumGrade = await prisma.curriculumGrade.findUnique({
      where: { name: assignment.grade.name },
    });
    const curriculumSubject = curriculumGrade
      ? await prisma.curriculumSubject.findFirst({
          where: { curriculumGradeId: curriculumGrade.id, name: sa.subject.name },
        })
      : null;
    if (!curriculumSubject) continue;

    const achievements = await prisma.learningAchievement.findMany({
      where: { curriculumUnit: { curriculumSubjectId: curriculumSubject.id } },
    });
    if (achievements.length === 0) continue;

    const scores = await prisma.assessmentScore.findMany({
      where: { studentId, learningAchievementId: { in: achievements.map((a) => a.id) } },
    });
    // Only achievements that have been scored count: a unit not yet taught
    // or assessed must not pull the result down as if it were a zero.
    const assessed = scores.filter((s) => s.regularScore != null || s.remedialScore != null);
    const casPercent = assessed.length > 0 ? computeSubjectResult(assessed).percentage : null;

    let examPercent: number | null = null;
    if (examWeight > 0) {
      const exams = (await prisma.examScore.findMany({ where: { studentId, subjectId: sa.subject.id } })).filter(
        (e) => e.marks != null && e.fullMarks > 0,
      );
      if (exams.length > 0) {
        examPercent = exams.reduce((n, e) => n + (e.marks! / e.fullMarks) * 100, 0) / exams.length;
      }
    }

    const percentage =
      casPercent != null && examPercent != null
        ? (casPercent * (100 - examWeight) + examPercent * examWeight) / 100
        : (casPercent ?? examPercent);
    const grade = percentage != null ? percentageToGrade(percentage) : { gpa: "—", grade: "—" };

    subjectRows.push({
      subjectId: sa.subject.id,
      subjectName: sa.subject.name,
      creditWeight: sa.subject.creditWeight,
      percentage: percentage ?? 0,
      gpa: grade.gpa,
      grade: grade.grade,
      casPercent,
      examPercent,
      assessed: assessed.length,
      total: achievements.length,
    });
  }

  const reported = subjectRows.filter((r) => r.casPercent != null || r.examPercent != null);
  const overall = computeReportCard(reported);
  const className = `${assignment.grade.name} ${assignment.section.name}`;

  return (
    <div className="cas-theme">
      <Breadcrumbs
        items={[
          { label: "Report cards", href: "/teacher/report-card" },
          { label: className, href: `/teacher/report-card/${sectionId}` },
          { label: student.name },
        ]}
      />
      <CasMasthead
        eyebrow={`Report card · ${activeYear ? activeYear.name : "No active academic year set"}`}
        title={student.name}
        identity={[
          { label: "School", value: school?.name ?? "—" },
          { label: "Class", value: className },
          { label: "Roll no.", value: student.rollNumber },
        ]}
      />

      {subjectRows.length === 0 ? (
        <div className="cas-notice mt-6">
          No subjects with continuous assessment data are set up for this class yet.
        </div>
      ) : (
        <>
        {/* The result first: it is what everyone opens this page for */}
        <dl className="cas-card mt-6 grid grid-cols-3 divide-x divide-[color:var(--cas-border)]">
          {[
            { label: "Percentage", value: `${overall.percentage.toFixed(1)}%` },
            { label: "GPA", value: overall.gpa.toFixed(2) },
            { label: "WGPA", value: overall.wgpa.toFixed(2) },
          ].map((figure) => (
            <div key={figure.label} className="p-4 md:px-6 md:py-5">
              <dt className="text-sm text-[color:var(--cas-ink-dim)]">{figure.label}</dt>
              <dd className="mt-2 text-2xl leading-none font-medium tabular-nums md:text-[32px]">
                {reported.length > 0 ? figure.value : "—"}
              </dd>
            </div>
          ))}
        </dl>
        {examWeight > 0 && (
          <p className="mt-2 text-sm text-[color:var(--cas-ink-dim)]">
            Class marks (CAS) count {100 - examWeight}% and exams {examWeight}%
          </p>
        )}
        <div className="cas-card mt-4 md:overflow-x-auto">
          <table className="cas-table cas-stack">
            <thead>
              <tr>
                <th>Subject</th>
                <th>CAS</th>
                {examWeight > 0 && <th>Exam</th>}
                <th>Percentage</th>
                <th>GPA</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {subjectRows.map((row) => (
                <tr key={row.subjectId}>
                  <td className="text-base font-medium">{row.subjectName}</td>
                  <td data-label="CAS">
                    <span>
                      {row.casPercent != null ? `${row.casPercent.toFixed(1)}%` : "—"}
                      <span className="block text-sm text-[color:var(--cas-ink-dim)]">
                        {row.assessed} of {row.total} outcomes assessed
                      </span>
                    </span>
                  </td>
                  {examWeight > 0 && (
                    <td data-label="Exam">
                      {row.examPercent != null ? `${row.examPercent.toFixed(1)}%` : "Not entered"}
                    </td>
                  )}
                  <td data-label="Percentage">
                    {row.casPercent != null || row.examPercent != null ? `${row.percentage.toFixed(1)}%` : "Not assessed yet"}
                  </td>
                  <td data-label="GPA">{row.gpa}</td>
                  <td data-label="Grade">
                    <span className="cas-grade-letter">{row.grade}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
