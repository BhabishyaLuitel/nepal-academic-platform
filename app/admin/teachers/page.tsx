import { Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { Field, TextInput, SubmitButton } from "@/components/ui/form";
import { createTeacher } from "./actions";

export default async function TeachersPage() {
  const session = await auth();
  const schoolId = session!.user.schoolId;

  const teachers = await prisma.user.findMany({
    where: { schoolId, role: "TEACHER" },
    orderBy: { name: "asc" },
    include: { _count: { select: { teacherAssignments: true } } },
  });

  return (
    <div>
      <CasMasthead title="Teachers" subtitle="Each teacher signs in with their own email and password." />

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="cas-card overflow-hidden">
        <table className="cas-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Classes</th>
            </tr>
          </thead>
          <tbody>
            {teachers.map((teacher) => (
              <tr key={teacher.id}>
                <td>{teacher.name}</td>
                <td className="text-[color:var(--cas-ink-dim)]">{teacher.email}</td>
                <td>{teacher._count.teacherAssignments}</td>
              </tr>
            ))}
            {teachers.length === 0 && (
              <tr>
                <td colSpan={3} className="text-[color:var(--cas-ink-dim)]">
                  No teachers yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="cas-card p-5">
        <h2 className="text-lg font-medium">Add teacher</h2>
        <form action={createTeacher} className="mt-4 space-y-4">
          <Field label="Full name">
            <TextInput name="name" required />
          </Field>
          <Field label="Email">
            <TextInput type="email" name="email" required />
          </Field>
          <Field label="Temporary password">
            <TextInput type="password" name="password" minLength={8} required />
          </Field>
          <SubmitButton icon={Plus}>Add teacher</SubmitButton>
        </form>
      </div>
      </div>
    </div>
  );
}
