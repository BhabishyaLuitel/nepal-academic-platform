"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { scheduleClassPlans } from "@/lib/planning";

async function ownedAssignment(assignmentId: string) {
  const session = await auth();
  if (!session?.user || session.user.role !== "TEACHER") redirect("/login");
  const assignment = await prisma.teacherAssignment.findFirst({
    where: { id: assignmentId, teacherId: session.user.id },
    include: { grade: true },
  });
  return assignment ? { assignment, session } : null;
}

async function redate(assignment: NonNullable<Awaited<ReturnType<typeof ownedAssignment>>>["assignment"]) {
  await scheduleClassPlans(prisma, {
    sectionId: assignment.sectionId,
    subjectId: assignment.subjectId,
    academicYearId: assignment.academicYearId,
    gradeOrder: assignment.grade.order,
  });
  revalidatePath(`/teacher/planning/${assignment.id}`, "layout");
}

function planWhere(assignment: { sectionId: string; subjectId: string; academicYearId: string }) {
  return { sectionId: assignment.sectionId, subjectId: assignment.subjectId, academicYearId: assignment.academicYearId };
}

/** Move a unit to another term (it goes to the end of that term). */
export async function moveUnitToTerm(formData: FormData) {
  const owned = await ownedAssignment(String(formData.get("assignmentId") ?? ""));
  if (!owned) return;
  const { assignment } = owned;
  const planId = String(formData.get("planId") ?? "");
  const termId = String(formData.get("termId") ?? "") || null;

  const plan = await prisma.academicPlan.findFirst({ where: { id: planId, ...planWhere(assignment) } });
  if (!plan || plan.termId === termId) return;
  if (termId) {
    const term = await prisma.term.findFirst({ where: { id: termId, academicYearId: assignment.academicYearId } });
    if (!term) return;
  }
  const last = await prisma.academicPlan.aggregate({
    where: { ...planWhere(assignment), termId },
    _max: { sequence: true },
  });
  await prisma.academicPlan.update({
    where: { id: plan.id },
    data: { termId, sequence: (last._max.sequence ?? 0) + 1 },
  });
  await redate(assignment);
}

/** Swap a unit with its neighbour in the same term. */
export async function moveUnitWithinTerm(formData: FormData) {
  const owned = await ownedAssignment(String(formData.get("assignmentId") ?? ""));
  if (!owned) return;
  const { assignment } = owned;
  const planId = String(formData.get("planId") ?? "");
  const direction = formData.get("direction") === "up" ? -1 : 1;

  const plan = await prisma.academicPlan.findFirst({ where: { id: planId, ...planWhere(assignment) } });
  if (!plan) return;
  const siblings = await prisma.academicPlan.findMany({
    where: { ...planWhere(assignment), termId: plan.termId },
    include: { curriculumUnit: { select: { order: true } } },
  });
  siblings.sort((a, b) => a.sequence - b.sequence || a.curriculumUnit.order - b.curriculumUnit.order);
  const index = siblings.findIndex((p) => p.id === plan.id);
  const other = siblings[index + direction];
  if (!other) return;

  // Renumber so sequences are distinct, then swap the two.
  const order = siblings.map((p) => p.id);
  [order[index], order[index + direction]] = [order[index + direction], order[index]];
  await prisma.$transaction(
    order.map((id, i) => prisma.academicPlan.update({ where: { id }, data: { sequence: i + 1 } })),
  );
  await redate(assignment);
}

/** Add a curriculum unit that has no plan yet to a term. */
export async function addUnitToTerm(formData: FormData) {
  const owned = await ownedAssignment(String(formData.get("assignmentId") ?? ""));
  if (!owned) return;
  const { assignment, session } = owned;
  const unitId = String(formData.get("unitId") ?? "");
  const termId = String(formData.get("termId") ?? "") || null;

  const existing = await prisma.academicPlan.findFirst({ where: { ...planWhere(assignment), curriculumUnitId: unitId } });
  if (existing) return;
  const topics = await prisma.curriculumTopic.findMany({ where: { curriculumUnitId: unitId }, orderBy: { order: "asc" } });
  if (topics.length === 0) return;
  const last = await prisma.academicPlan.aggregate({ where: { ...planWhere(assignment), termId }, _max: { sequence: true } });

  await prisma.academicPlan.create({
    data: {
      schoolId: session.user.schoolId,
      ...planWhere(assignment),
      gradeId: assignment.gradeId,
      curriculumUnitId: unitId,
      teacherId: session.user.id,
      termId,
      sequence: (last._max.sequence ?? 0) + 1,
      periods: { create: topics.map((t, i) => ({ periodNumber: i + 1, curriculumTopicId: t.id })) },
    },
  });
  await redate(assignment);
}

/** Recompute every period date from the school calendar. */
export async function redateFromCalendar(formData: FormData) {
  const owned = await ownedAssignment(String(formData.get("assignmentId") ?? ""));
  if (!owned) return;
  await redate(owned.assignment);
}
