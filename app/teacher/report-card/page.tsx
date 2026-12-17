import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { TapRow } from "@/components/ui/tap-row";

export default async function ReportCardHomePage() {
  const session = await auth();
  const teacherId = session!.user.id;

  const assignments = await prisma.teacherAssignment.findMany({
    where: { teacherId },
    include: { grade: true, section: true },
    orderBy: { grade: { order: "asc" } },
  });

  const sectionsById = new Map<string, { id: string; gradeName: string; sectionName: string }>();
  for (const a of assignments) {
    sectionsById.set(a.sectionId, {
      id: a.sectionId,
      gradeName: a.grade.name,
      sectionName: a.section.name,
    });
  }
  const sections = [...sectionsById.values()];

  return (
    <div className="cas-theme">
      <CasMasthead
        title="Report cards"
        subtitle="Choose a class. GPA, WGPA and percentage are worked out for you."
      />

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {sections.map((section) => (
          <TapRow
            key={section.id}
            href={`/teacher/report-card/${section.id}`}
            title={`${section.gradeName} ${section.sectionName}`}
          />
        ))}
        {sections.length === 0 && (
          <p className="cas-notice">
            No classes assigned yet. Ask your school admin to assign you a subject and class.
          </p>
        )}
      </div>
    </div>
  );
}
