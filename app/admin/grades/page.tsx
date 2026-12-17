import { Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { Field, TextInput, SubmitButton } from "@/components/ui/form";
import { createGrade, createSection, setExamWeight } from "./actions";

export default async function GradesPage() {
  const session = await auth();
  const schoolId = session!.user.schoolId;

  const grades = await prisma.grade.findMany({
    where: { schoolId },
    orderBy: { order: "asc" },
    include: { sections: { orderBy: { name: "asc" } } },
  });

  return (
    <div>
      <CasMasthead title="Grades and sections" subtitle="The classes in your school, and how each one is assessed." />

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        {grades.map((grade) => (
          <div key={grade.id} className="cas-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">{grade.name}</h2>
              <span className="text-sm text-[color:var(--cas-ink-dim)]">Order {grade.order}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {grade.sections.map((section) => (
                <span
                  key={section.id}
                  className="cas-badge"
                >
                  Section {section.name}
                </span>
              ))}
              {grade.sections.length === 0 && (
                <span className="text-sm text-[color:var(--cas-ink-dim)]">No sections yet</span>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-[color:var(--cas-border)] pt-4">
            <form action={createSection} className="flex items-end gap-2">
              <input type="hidden" name="gradeId" value={grade.id} />
              <div className="w-28">
                <Field label="Add section">
                  <TextInput name="name" placeholder="A" required />
                </Field>
              </div>
              <SubmitButton icon={Plus} variant="secondary">Add</SubmitButton>
            </form>
            <form action={setExamWeight} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="gradeId" value={grade.id} />
              <label className="block space-y-1 text-[15px] font-medium">
                <span className="block">How it is assessed</span>
                <select
                  name="examWeight"
                  defaultValue={String(grade.examWeight)}
                  className="cas-text"
                >
                  <option value="0">CAS only (no terminal exams)</option>
                  <option value="50">CAS 50% + terminal exams 50%</option>
                  {grade.examWeight !== 0 && grade.examWeight !== 50 && (
                    <option value={String(grade.examWeight)}>Exams {grade.examWeight}%</option>
                  )}
                </select>
              </label>
              <SubmitButton variant="secondary">Save</SubmitButton>
            </form>
            </div>
          </div>
        ))}
        {grades.length === 0 && (
          <p className="cas-notice">No grades yet.</p>
        )}
      </div>

      <div className="cas-card p-5">
        <h2 className="text-lg font-medium">Add grade</h2>
        <form action={createGrade} className="mt-4 space-y-4">
          <Field label="Name">
            <TextInput name="name" placeholder="Grade 6" required />
          </Field>
          <Field label="Order">
            <TextInput type="number" name="order" defaultValue={grades.length + 1} required />
          </Field>
          <SubmitButton icon={Plus}>Add grade</SubmitButton>
        </form>
      </div>
      </div>
    </div>
  );
}
