import Link from "next/link";
import { Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { Field, TextInput, Select, SubmitButton } from "@/components/ui/form";
import { createStudent } from "./actions";

type SearchParams = Promise<{ sectionId?: string }>;

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { sectionId } = await searchParams;
  const session = await auth();
  const schoolId = session!.user.schoolId;

  const grades = await prisma.grade.findMany({
    where: { schoolId },
    orderBy: { order: "asc" },
    include: { sections: { orderBy: { name: "asc" } } },
  });

  const sections = grades.flatMap((grade) =>
    grade.sections.map((section) => ({
      id: section.id,
      label: `${grade.name} ${section.name}`,
    })),
  );

  // Only trust sectionId from the query string if it's actually one of this
  // admin's own school's sections — otherwise an admin could view another
  // school's student roster (name, DOB, guardian contact) just by editing
  // the URL.
  const requestedSection = sectionId && sections.some((s) => s.id === sectionId) ? sectionId : undefined;
  const selectedSection = requestedSection ?? sections[0]?.id;

  const students = selectedSection
    ? (
        await prisma.student.findMany({
          where: { sectionId: selectedSection },
        })
      ).sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber))
    : [];

  return (
    <div>
      <CasMasthead title="Students" subtitle="Choose a class to see its students or add a new one." />

      <nav aria-label="Classes" className="mt-6 flex flex-wrap gap-2">
        {sections.map((section) => (
          <Link
            key={section.id}
            href={`/admin/students?sectionId=${section.id}`}
            aria-current={selectedSection === section.id ? "page" : undefined}
            className="chip"
          >
            {section.label}
          </Link>
        ))}
        {sections.length === 0 && (
          <p className="cas-notice">
            Add a grade and section first before adding students.
          </p>
        )}
      </nav>

      {selectedSection && (
        <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="cas-card overflow-hidden">
            <table className="cas-table">
              <thead>
                <tr>
                  <th>Roll no.</th>
                  <th>Name</th>
                  <th>Guardian</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td>{student.rollNumber}</td>
                    <td>{student.name}</td>
                    <td className="text-[color:var(--cas-ink-dim)]">
                      {student.guardianName
                        ? `${student.guardianName}${student.guardianRelation ? ` (${student.guardianRelation})` : ""}`
                        : "—"}
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td colSpan={3} className="text-[color:var(--cas-ink-dim)]">
                      No students in this section yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="cas-card p-5">
            <h2 className="text-lg font-medium">Add student</h2>
            <form action={createStudent} className="mt-4 space-y-4">
              <input type="hidden" name="sectionId" value={selectedSection} />
              <Field label="Full name">
                <TextInput name="name" required />
              </Field>
              <Field label="Roll number">
                <TextInput name="rollNumber" required />
              </Field>
              <Field label="Date of birth (optional)">
                <TextInput type="date" name="dateOfBirth" />
              </Field>
              <Field label="Guardian name (optional)">
                <TextInput name="guardianName" />
              </Field>
              <Field label="Guardian relation (optional)">
                <Select name="guardianRelation" defaultValue="">
                  <option value="">—</option>
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Guardian">Guardian</option>
                </Select>
              </Field>
              <Field label="Guardian phone (optional)">
                <TextInput name="guardianPhone" />
              </Field>
              <SubmitButton icon={Plus}>Add student</SubmitButton>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
