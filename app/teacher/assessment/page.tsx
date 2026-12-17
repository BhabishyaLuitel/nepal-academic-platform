import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { CasGuide } from "@/components/assessment/cas-guide";
import { TapRow } from "@/components/ui/tap-row";

export default async function AssessmentHomePage() {
  const session = await auth();
  const teacherId = session!.user.id;

  const assignments = await prisma.teacherAssignment.findMany({
    where: { teacherId },
    include: { subject: true, grade: true, section: true, academicYear: true },
    orderBy: { grade: { order: "asc" } },
  });

  return (
    <div className="cas-theme">
      <CasMasthead
        title="Marks"
        subtitle="Choose the class you want to mark."
        actions={<CasGuide />}
      />

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {assignments.map((assignment) => (
          <TapRow
            key={assignment.id}
            href={`/teacher/assessment/${assignment.id}`}
            title={`${assignment.grade.name} ${assignment.section.name}`}
            detail={`${assignment.subject.name} · ${assignment.academicYear.name}`}
          />
        ))}
        {assignments.length === 0 && (
          <p className="cas-notice">
            No classes assigned yet. Ask your school admin to assign you a subject and class.
          </p>
        )}
      </div>
    </div>
  );
}
