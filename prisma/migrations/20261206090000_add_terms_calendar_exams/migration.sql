-- CreateEnum
CREATE TYPE "CalendarEventKind" AS ENUM ('HOLIDAY', 'EXAM', 'EVENT', 'NATIONAL_DAY', 'INFO');

-- AlterTable
ALTER TABLE "AcademicPlan" ADD COLUMN     "sequence" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "termId" TEXT;

-- AlterTable
ALTER TABLE "CurriculumSubject" ADD COLUMN     "overview" JSONB;

-- AlterTable
ALTER TABLE "CurriculumTopic" ADD COLUMN     "kind" TEXT;

-- AlterTable
ALTER TABLE "CurriculumUnit" ADD COLUMN     "practicalPeriods" INTEGER,
ADD COLUMN     "product" TEXT,
ADD COLUMN     "strand" TEXT,
ADD COLUMN     "theoryPeriods" INTEGER;

-- AlterTable
ALTER TABLE "Grade" ADD COLUMN     "examWeight" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "LearningOutcome" ADD COLUMN     "code" TEXT;

-- CreateTable
CREATE TABLE "Term" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "examStart" TIMESTAMP(3),
    "examEnd" TIMESTAMP(3),
    "resultDate" TIMESTAMP(3),

    CONSTRAINT "Term_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalendarEvent" (
    "id" TEXT NOT NULL,
    "academicYearId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "bsLabel" TEXT,
    "kind" "CalendarEventKind" NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "grades" INTEGER[],
    "noClass" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CalendarEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamScore" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "termId" TEXT NOT NULL,
    "marks" DOUBLE PRECISION,
    "fullMarks" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "recordedByTeacherId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamScore_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Term_academicYearId_order_key" ON "Term"("academicYearId", "order");

-- CreateIndex
CREATE INDEX "CalendarEvent_academicYearId_startDate_idx" ON "CalendarEvent"("academicYearId", "startDate");

-- CreateIndex
CREATE INDEX "ExamScore_subjectId_termId_idx" ON "ExamScore"("subjectId", "termId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamScore_studentId_subjectId_termId_key" ON "ExamScore"("studentId", "subjectId", "termId");

-- AddForeignKey
ALTER TABLE "Term" ADD CONSTRAINT "Term_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEvent" ADD CONSTRAINT "CalendarEvent_academicYearId_fkey" FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicPlan" ADD CONSTRAINT "AcademicPlan_termId_fkey" FOREIGN KEY ("termId") REFERENCES "Term"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamScore" ADD CONSTRAINT "ExamScore_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamScore" ADD CONSTRAINT "ExamScore_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamScore" ADD CONSTRAINT "ExamScore_termId_fkey" FOREIGN KEY ("termId") REFERENCES "Term"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamScore" ADD CONSTRAINT "ExamScore_recordedByTeacherId_fkey" FOREIGN KEY ("recordedByTeacherId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

