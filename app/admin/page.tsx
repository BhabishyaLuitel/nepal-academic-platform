import { CasMasthead } from "@/components/assessment/cas-masthead";
import { TapRow } from "@/components/ui/tap-row";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminCasGuide } from "@/components/admin/admin-cas-guide";

export default async function AdminOverviewPage() {
  const session = await auth();
  const schoolId = session!.user.schoolId;

  const [academicYears, grades, students, subjects, teachers, assignments] = await Promise.all([
    prisma.academicYear.count({ where: { schoolId } }),
    prisma.grade.count({ where: { schoolId } }),
    prisma.student.count({ where: { section: { grade: { schoolId } } } }),
    prisma.subject.count({ where: { schoolId } }),
    prisma.user.count({ where: { schoolId, role: "TEACHER" } }),
    prisma.teacherAssignment.count({ where: { teacher: { schoolId } } }),
  ]);

  const steps = [
    { href: "/admin/academic-years", title: "Academic years", count: academicYears },
    { href: "/admin/grades", title: "Grades and sections", count: grades },
    { href: "/admin/students", title: "Students", count: students },
    { href: "/admin/subjects", title: "Subjects", count: subjects },
    { href: "/admin/teachers", title: "Teachers", count: teachers },
    { href: "/admin/assignments", title: "Who teaches what", count: assignments },
  ];

  return (
    <div>
      <CasMasthead
        title="School setup"
        subtitle="Work down this list. Teachers can start planning once every line has something in it."
        actions={<AdminCasGuide />}
      />
      <ol className="mt-6 max-w-3xl space-y-2">
        {steps.map((step) => (
          <li key={step.href}>
            <TapRow
              href={step.href}
              title={step.title}
              detail={step.count === 0 ? "Nothing added yet" : `${step.count} added`}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
