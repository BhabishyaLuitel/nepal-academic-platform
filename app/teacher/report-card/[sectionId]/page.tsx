import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { TapRow } from "@/components/ui/tap-row";
import { CasMasthead } from "@/components/assessment/cas-masthead";

export default async function ReportCardSectionPage(
  props: PageProps<"/teacher/report-card/[sectionId]">,
) {
  const { sectionId } = await props.params;
  const session = await auth();
  const teacherId = session!.user.id;

  const assignment = await prisma.teacherAssignment.findFirst({
    where: { sectionId, teacherId },
    include: { grade: true, section: true },
  });
  if (!assignment) notFound();

  const students = (
    await prisma.student.findMany({ where: { sectionId } })
  ).sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber));

  const className = `${assignment.grade.name} ${assignment.section.name}`;

  return (
    <div className="cas-theme">
      <Breadcrumbs
        items={[{ label: "Report cards", href: "/teacher/report-card" }, { label: className }]}
      />
      <CasMasthead
        title={className}
        subtitle="Choose a student to see their report card."
      />

      <div className="mt-6 grid gap-2 md:grid-cols-2">
        {students.map((student) => (
          <TapRow
            key={student.id}
            href={`/teacher/report-card/${sectionId}/${student.id}`}
            title={student.name}
            detail={`Roll no. ${student.rollNumber}`}
          />
        ))}
        {students.length === 0 && <p className="cas-notice">No students in this section yet.</p>}
      </div>
    </div>
  );
}
