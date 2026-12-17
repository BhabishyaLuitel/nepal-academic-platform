"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Save terminal-exam marks for every student of the class for one term. */
export async function saveExamMarks(formData: FormData) {
  const session = await auth();
  if (!session?.user || session.user.role !== "TEACHER") redirect("/login");

  const assignmentId = String(formData.get("assignmentId") ?? "");
  const termId = String(formData.get("termId") ?? "");
  const assignment = await prisma.teacherAssignment.findFirst({
    where: { id: assignmentId, teacherId: session.user.id },
  });
  if (!assignment) return;
  const term = await prisma.term.findFirst({ where: { id: termId, academicYearId: assignment.academicYearId } });
  if (!term) return;

  const fullMarks = Number(formData.get("fullMarks"));
  if (!Number.isFinite(fullMarks) || fullMarks <= 0) return;

  const students = await prisma.student.findMany({ where: { sectionId: assignment.sectionId }, select: { id: true } });
  const writes = students.map((student) => {
    const raw = String(formData.get(`marks_${student.id}`) ?? "").trim();
    const value = raw === "" ? null : Number(raw);
    const marks = value === null || !Number.isFinite(value) ? null : Math.min(fullMarks, Math.max(0, value));
    return prisma.examScore.upsert({
      where: { studentId_subjectId_termId: { studentId: student.id, subjectId: assignment.subjectId, termId } },
      update: { marks, fullMarks, recordedByTeacherId: session.user.id },
      create: {
        studentId: student.id,
        subjectId: assignment.subjectId,
        termId,
        marks,
        fullMarks,
        recordedByTeacherId: session.user.id,
      },
    });
  });
  await prisma.$transaction(writes);

  revalidatePath(`/teacher/exams/${assignmentId}`);
  redirect(`/teacher/exams/${assignmentId}?term=${termId}&saved=1`);
}
