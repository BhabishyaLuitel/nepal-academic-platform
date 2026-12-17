import { Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { Field, TextInput, SubmitButton } from "@/components/ui/form";
import { createAcademicYear, setActiveAcademicYear } from "./actions";

const formatDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function AcademicYearsPage() {
  const session = await auth();
  const schoolId = session!.user.schoolId;

  const years = await prisma.academicYear.findMany({
    where: { schoolId },
    orderBy: { startDate: "desc" },
  });

  return (
    <div>
      <CasMasthead title="Academic years" subtitle="The active year is the one teachers see." />

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="cas-card overflow-hidden">
        <table className="cas-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {years.map((year) => (
              <tr key={year.id}>
                <td>{year.name}</td>
                <td className="text-[color:var(--cas-ink-dim)]">{formatDate(year.startDate)}</td>
                <td className="text-[color:var(--cas-ink-dim)]">{formatDate(year.endDate)}</td>
                <td>
                  {year.isActive ? (
                    <span className="cas-badge">Active</span>
                  ) : (
                    <span className="text-[color:var(--cas-ink-dim)]">Not active</span>
                  )}
                </td>
                <td className="text-right">
                  {!year.isActive && (
                    <form action={setActiveAcademicYear}>
                      <input type="hidden" name="id" value={year.id} />
                      <button
                        type="submit"
                        className="text-link"
                      >
                        Set active
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {years.length === 0 && (
              <tr>
                <td colSpan={5} className="text-[color:var(--cas-ink-dim)]">
                  No academic years yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="cas-card p-5">
        <h2 className="text-lg font-medium">Add academic year</h2>
        <form action={createAcademicYear} className="mt-4 space-y-4">
          <Field label="Name">
            <TextInput name="name" placeholder="2082/83 B.S." required />
          </Field>
          <Field label="Start date">
            <TextInput type="date" name="startDate" required />
          </Field>
          <Field label="End date">
            <TextInput type="date" name="endDate" required />
          </Field>
          <SubmitButton icon={Plus}>Add academic year</SubmitButton>
        </form>
      </div>
      </div>
    </div>
  );
}
