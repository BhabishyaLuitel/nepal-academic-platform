import { Check } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { Field, Select, SubmitButton } from "@/components/ui/form";
import { createAssignment } from "./actions";

export default async function AssignmentsPage() {
  const session = await auth();
  const schoolId = session!.user.schoolId;

  const [assignments, teachers, subjects, grades, academicYears] = await Promise.all([
    prisma.teacherAssignment.findMany({
      where: { teacher: { schoolId } },
      include: { teacher: true, subject: true, grade: true, section: true, academicYear: true },
      orderBy: { grade: { order: "asc" } },
    }),
    prisma.user.findMany({ where: { schoolId, role: "TEACHER" }, orderBy: { name: "asc" } }),
    prisma.subject.findMany({ where: { schoolId }, orderBy: { name: "asc" } }),
    prisma.grade.findMany({
      where: { schoolId },
      orderBy: { order: "asc" },
      include: { sections: { orderBy: { name: "asc" } } },
    }),
    prisma.academicYear.findMany({ where: { schoolId }, orderBy: { startDate: "desc" } }),
  ]);

  const classOptions = grades.flatMap((grade) =>
    grade.sections.map((section) => ({
      value: `${grade.id}:${section.id}`,
      label: `${grade.name} ${section.name}`,
    })),
  );

  const canCreate =
    teachers.length > 0 && subjects.length > 0 && classOptions.length > 0 && academicYears.length > 0;

  return (
    <div>
      <CasMasthead title="Who teaches what" subtitle="A class shows up for a teacher once you add it here." />

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="cas-card overflow-hidden">
        <table className="cas-table">
          <thead>
            <tr>
              <th>Teacher</th>
              <th>Subject</th>
              <th>Class</th>
              <th>Academic year</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((assignment) => (
              <tr key={assignment.id}>
                <td className="whitespace-nowrap">{assignment.teacher.name}</td>
                <td>{assignment.subject.name}</td>
                <td className="whitespace-nowrap">
                  {assignment.grade.name} {assignment.section.name}
                </td>
                <td className="text-[color:var(--cas-ink-dim)] whitespace-nowrap">{assignment.academicYear.name}</td>
              </tr>
            ))}
            {assignments.length === 0 && (
              <tr>
                <td colSpan={4} className="text-[color:var(--cas-ink-dim)]">
                  No assignments yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="cas-card p-5">
        <h2 className="text-lg font-medium">Give a teacher a class</h2>
        {canCreate ? (
          <form action={createAssignment} className="mt-4 space-y-4">
            <Field label="Teacher">
              <Select name="teacherId" required defaultValue="">
                <option value="" disabled>
                  Select teacher
                </option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Subject">
              <Select name="subjectId" required defaultValue="">
                <option value="" disabled>
                  Select subject
                </option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Class">
              <Select name="classKey" required defaultValue="">
                <option value="" disabled>
                  Select class
                </option>
                {classOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Academic year">
              <Select name="academicYearId" required defaultValue="">
                <option value="" disabled>
                  Select academic year
                </option>
                {academicYears.map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.name}
                  </option>
                ))}
              </Select>
            </Field>
            <SubmitButton icon={Check}>Give this class</SubmitButton>
          </form>
        ) : (
          <p className="mt-2 text-[15px] text-[color:var(--cas-ink-dim)]">
            Add at least one academic year, grade with a section, subject and teacher
            first.
          </p>
        )}
      </div>
      </div>
    </div>
  );
}
