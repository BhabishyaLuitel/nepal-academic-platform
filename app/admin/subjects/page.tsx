import { Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { Field, TextInput, SubmitButton } from "@/components/ui/form";
import { createSubject } from "./actions";

export default async function SubjectsPage() {
  const session = await auth();
  const schoolId = session!.user.schoolId;

  const subjects = await prisma.subject.findMany({
    where: { schoolId },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <CasMasthead title="Subjects" subtitle="Every subject taught in the school." />

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="cas-card overflow-hidden">
        <table className="cas-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Code</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map((subject) => (
              <tr key={subject.id}>
                <td>{subject.name}</td>
                <td className="text-[color:var(--cas-ink-dim)]">{subject.code ?? "—"}</td>
              </tr>
            ))}
            {subjects.length === 0 && (
              <tr>
                <td colSpan={2} className="text-[color:var(--cas-ink-dim)]">
                  No subjects yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="cas-card p-5">
        <h2 className="text-lg font-medium">Add subject</h2>
        <form action={createSubject} className="mt-4 space-y-4">
          <Field label="Name">
            <TextInput name="name" placeholder="Mathematics" required />
          </Field>
          <Field label="Code (optional)">
            <TextInput name="code" placeholder="MATH" />
          </Field>
          <SubmitButton icon={Plus}>Add subject</SubmitButton>
        </form>
      </div>
      </div>
    </div>
  );
}
