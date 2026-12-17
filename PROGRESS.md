# Project Progress

_Last updated: 2026-12-06_

See also [HANDBOOK.md](HANDBOOK.md) for the fuller domain-knowledge/architecture write-up
this file's details feed into.

## Goal

This app is one feature of the school's own website (springdale.edu.np) — not the whole
result-processing system. The school already has result processing for Grades 6–10
elsewhere; this app covers **only Grades 1–5**, and only the teacher/admin-facing views
for that range.

The core deliverable is an automated pipeline: a teacher enters evaluation marks (the
same 1–4 scale already used in the school's physical CAS register book, daily or
weekly), and the app automatically calculates **GPA**, **WGPA**, and **Percentage** —
per subject and overall — then generates the **report card**. No manual tallying.

The non-negotiable design constraint: teachers are non-technical, so the UI must mirror
the physical hardcopy register closely enough that their existing muscle memory carries
over with **zero retraining**. Pixel-exact matching to the real hardcopy pages is
pending — the user is providing photos of the actual register separately.

## Phases

| Phase | Status | Scope |
|---|---|---|
| 1 | ✅ Done | School setup, curriculum database, AI-generated lesson plans |
| 2 | ✅ Done (today) | Marks-entry + GPA/WGPA/Percentage calculation engine |
| 3 | ✅ Done (today) | Full pipeline end-to-end — marks entry → GPA/WGPA/Percentage → report card. Generic UI approved for this phase; pixel-exact hardcopy match deferred |
| 4 | 🔶 In progress | See §"Phase 4 — in progress" below |

## What's built

### Admin
Academic years, grades/sections, subjects, teachers, teacher assignments — CRUD, scoped
to the signed-in admin's school. Plain, calm design in the school's green
(redesigned December 2026 for phone and non-technical use; see HANDBOOK section 5).

### Teacher
- **My Classes**, **Curriculum** browser (read-only), **Academic planning** (curriculum
  unit → period breakdown), **AI lesson plans** (Gemini-generated, editable per period).
- **Assessment (Continuous Assessment / CAS)** — per-unit class-wide scoring grid, plus
  a per-student page with three tabs:
  - **Assessment Record** — regular + remedial 1–4 scores per learning achievement,
    live sum/percentage/grade footer.
  - **Rubrics** *(built today)* — the 4 core rubrics (Classroom & Lab Participation,
    Oral Task, Written Task, Project & Practical Work), each with 4 criteria, for the
    Computer subject (Grades 3–5). Click-to-select scoring (not contenteditable —
    deliberately separate DOM elements from any editable text, per a known browser
    click/focus-race bug in an earlier prototype). Live sum/percentage/grade footer,
    saves and persists correctly.
  - **Grading Scale** — reference tables. The percentage→GPA conversion now uses the
    value verified against the actual photographed register (**B = 2.5**), correcting
    an earlier draft document's unverified value (2.8).
- **Report Card** *(new today)* — `/teacher/report-card`: pick a class → pick a student
  → see every subject's Percentage/GPA/Grade, aggregated live across **all** curriculum
  units for that subject, plus an overall **GPA**, **WGPA**, and **Percentage** footer
  for the student. Verified end-to-end: entering a mark in one subject's Assessment
  Record immediately changes that subject's row and the overall footer on this page.

### Data model additions (today)
- `Subject.creditWeight` (`Float`, default `1`) — used for WGPA; all subjects currently
  weighted equally until an admin UI exists to customize it.
- `Rubric` / `RubricCriterion` / `RubricScore` — migrated and wired up (schema existed
  from an earlier session but had never been migrated or built against).
- `lib/grading.ts` additions: `computeSubjectResult` (whole-subject aggregate, reuses
  `computeUnitResult`'s math across every unit instead of one), `computeRubricResult`,
  `computeReportCard` (cross-subject GPA/WGPA/Percentage rollup), `gpaToNumber`.

### Content seeded
CAS content (curriculum units + learning achievements, 1–4 scale) seeded for:
**Computer** (Grades 3–5), **Nepali** (Grades 1–5, Devanagari), **English**
(Grades 1–5), **Mathematics** (Grades 1–5), **Science and Technology** (Grades 4–5),
**Social Studies** (Grades 4–5, Devanagari), **Health/Physical/Creative Arts**
(Grades 4–5), **Hamro Serofero** (Grades 1–3, Devanagari — the integrated subject
covering what Science/Social/HPE do at higher grades). All first-draft content,
pending the school's review; see Phase 4 above for the Devanagari fix and the
Grade 1–2 extension.

4 rubrics × 4 criteria seeded for every subject at whatever grades its CAS content
covers — Computer keeps its own computer-lab-tailored version (an earlier, deliberate
customization); every other subject uses the generic 4 rubrics transcribed verbatim
from the photographed rubrics booklet (Devanagari for Nepali/Social Studies/Hamro
Serofero, English elsewhere).

## Phase 4 — in progress

The user provided real photos of the physical CAS register (student intake pages,
health tracking, the usage-instructions page, the rubrics booklet, and filled/blank
Nepali ledger pages). This **confirmed** several things already built were correct
(the formula, the achievement scale, the ledger column layout) and **fixed** one real
bug (B = 2.5, not 2.8 — was wrong in an earlier unreviewed draft). See
[HANDBOOK.md §3](HANDBOOK.md#3-domain-knowledge-the-physical-cas-register) for the
full domain write-up from those photos.

Done since:
- **Nepali / Social Studies / Hamro Serofero content rewritten in Devanagari.** These
  three subjects are Nepali-medium; their skill-area names and learning achievements
  were in English by mistake. Grade 5 Nepali's "Poetry" unit now reproduces the
  school's own photographed example verbatim (verified live, exact match). Every other
  subject stays English, per direction.
- **Grades 1–2 curriculum content added.** Every subject previously started at Grade 3
  minimum — Grades 1 and 2 had zero CAS content despite having enrolled students.
  Extended Nepali, English, Mathematics, and Hamro Serofero down to Grades 1–2.
  Science, Social Studies, HPE, and Computer intentionally still start later (4, 4, 4,
  3) — that's an existing design choice (matches Nepal's integrated 1–3 curriculum
  shape), not an oversight.
- Attempted to source curriculum content directly from Nepal's CDC government site;
  access proved unreliable (repeated 404s/timeouts across 6+ attempts on
  moecdc.gov.np, its e-library, and mirror hosts). Proceeding instead with
  officially-verified structure (the grading formula/scale, the register's own
  subject/skill-area shape) as the calibration reference, writing first-draft content
  to match — this was explicitly approved by the user rather than blocking on
  further gov.np access attempts.
- **Rubrics extended to every subject.** The 4 core rubrics turned out to be
  subject-agnostic in the actual booklet (not Computer-specific as first assumed) —
  transcribed verbatim from the photos and seeded for every subject at its existing
  grade range. Verified live against the photos (exact match).
- **Side-panel usage guide added**, teacher and admin dashboards. A "Guide" button
  opens a slide-over explaining the 1-4 scale, the percentage/grade formula, and how
  to use the click-to-select rubrics — right on the pages where the work happens, not
  a separate help page.
- **Curriculum browser page redesigned.** It used to always show empty Topics/Learning
  Outcomes/Competencies sections for CAS-only units (that content lives in a different
  part of the schema). Now: card grids instead of pill rows, unit cards show a real
  content count, the CAS skill-areas table renders when present, empty sections are
  hidden instead of shown blank, and a subject-level rubrics preview was added.
- **Custom, per-unit rubrics.** `Rubric` gained an optional `curriculumUnitId` (null =
  generic/subject-wide, set = scoped to one unit) and `createdByTeacherId`. A new
  `/teacher/assessment/[assignmentId]/[unitId]/rubrics` page lets a teacher build a
  rubric just for that unit (dynamic add/remove criteria form), matching the
  photographed "Local Heritage Exploration" example's shape. It shows up automatically
  on every student's Rubrics tab alongside the 4 generic ones — verified live.
  Migrated by hand-writing the SQL and applying via `migrate deploy`, since both
  `migrate dev` and `db push` need either interactive confirmation or Prisma's
  AI-agent dangerous-action override, neither available/appropriate here.
- **Computer-vision ledger ingestion.** Teachers keep filling the physical paper
  ledger exactly as before; a photo of the filled page uploads via a new panel next
  to the Assessment Record table, Gemini vision reads the handwritten 1-4 scores per
  skill area (`lib/ledger-scan.ts` — same `generateContent`/`responseSchema` pattern
  as lesson-plan generation, plus an image part; told explicitly to return null on
  anything unclear rather than guess), and the values are written the same way a
  manual entry would be. The teacher reviews them against the photo — shown
  side-by-side — through the exact same Save flow already used for manual entry, no
  new review UI needed. New `LedgerPhoto` model (one photo per student × unit,
  stored as bytes; same hand-written-migration approach as the rubrics one above).
  Verified: the extraction pipeline read all 8 values back with 100% accuracy
  against a generated test table (a real handwritten page could only come from the
  school); the upload/storage/display path was verified by inserting a test photo
  directly, since browser automation can't drive native file-picker dialogs.

This closes out the original five-item queue (CDC content → rubrics for every
subject → guide panels → curriculum page redesign → custom rubrics → CV ingestion).

Still open:
- **CDC-calibrated content for the remaining subjects/grades** not yet revisited since
  the photos arrived (English, Math, Science, HPE, Computer content predates this
  round — it's in the right language already, just not yet re-checked against the
  register's actual difficulty level/style).
- Other assessment tool types from the rubrics booklet, beyond rubrics: Checklist,
  Rating Scale, Anecdotal Record, Peer/Self/Parent-feedback rubrics (see HANDBOOK §3.3).
- **Pixel-exact hardcopy visual match** for the ledger itself (current UI is the app's
  general premium design, not a literal register replica).
- **No printable/PDF report card** — web page only, no print stylesheet or export.
  Per direction, the digital ledger does *not* need signature lines — those stay on
  the physical page.
- **No "Term" concept** — report card aggregates the whole active academic year, not a
  specific term/quarter. Unconfirmed whether the real register has terms.
- **WGPA == GPA today** — every subject's `creditWeight` defaults to `1`, no admin UI
  to set real per-subject weights yet.
- **Student intake / health-tracking pages** — real rosters with full family/contact
  detail were provided for Grades 1–2 (Grades 3–5 rosters already match what's
  seeded); deliberately deferred, not yet acted on.
- No offline support.

## Computer curriculum, Grades 3–7, mapped to the 2083 calendar (2026-12-06)

- **New Computer curriculum** for Grades 3–7 (replaces the old Grade 3–5 draft), from the
  approved "Grades 3-7 Computer Progression Map": 32 units, each with coded learning
  outcomes (G4.5.2 = Grade 4, Unit 5, outcome 2), Th/Pr periods, strand, student product,
  five CAS achievements (one per register skill area) and a 4×4 unit project rubric.
  Content lives in `prisma/computer/grade3.ts` … `grade7.ts`; re-run with
  `npx tsx prisma/seed-computer.ts` (also part of `npm run db:seed`).
- **CDC-format front matter** per grade (`CurriculumSubject.overview`): introduction,
  grade competencies, scope and sequence, facilitation, evaluation method, and for
  Grades 6–7 a terminal-exam blueprint. Shown on the Curriculum page.
- **School calendar 2083 B.S.** (`prisma/data/calendar-2083.ts`, Kartik–Chaitra from the
  printed calendar) → `Term` and `CalendarEvent` tables. Terms 1–2 have no dates (pages
  not provided). Academic year renamed from the mislabelled "2082/83 B.S." to "2083 B.S."
- **Year plan** (`/teacher/planning/[assignmentId]`): units by term, every period dated
  by week (one Sun–Tue, one Wed–Fri, skipping holidays/exams/events) via
  `lib/planning.ts`; move units between terms, reorder, re-date; capacity warning.
  Terms 1–2 units are marked taught (curriculum adopted mid-year).
- **Lesson plans** for every Third Term and Final Term period. Full unit plans exist for
  all Term 3/Final units (used from 2084). In 2083 the Third Term is **condensed** into the
  8 periods left from Mangsir 20 to the exam (`prisma/computer/term3-2083.ts`, 40 plans);
  the Final Term uses the full plans (20 per grade). 140 lesson plans in the database.
- **Re-dating rule:** taught/skipped periods keep their dates; planned periods are placed
  only on calendar slots from today (Nepal time) on.
- **Gemini model** switched from `gemini-2.5-flash` (retiring) to `gemini-3.5-flash-lite`;
  override with `GEMINI_MODEL` in `.env`. Lesson-plan generation re-tested; ledger photo
  scan (same model, parked feature) not re-tested.
- **Grades 6–7 added** (Computer only) with `Grade.examWeight` = 50: terminal-exam marks
  entry (`/teacher/exams/[assignmentId]`), report card = CAS 50% + exam 50%. Admin can
  set CAS-only or 50/50 per grade.
- **Report card change (all subjects):** only assessed outcomes count toward CAS %;
  unassessed units no longer count as zero. Shows "x of y outcomes assessed".
- Open: Grade 6–7 student rosters not entered; Baisakh–Ashwin calendar pages; confirm
  "Primary" = Grades 1–5 and "Secondary" = 6–10 for calendar events.

## What the final product must look like

A teacher opens the app and sees something that **looks and behaves like the paper
register they already use** — same table layout, same column order, the same 1–4
entry pattern, the same percentage/grade footer — for both the per-subject CAS ledger
and the whole-school report card. The goal is that a non-technical teacher never needs
training, because the digital version is a direct mirror of the paper one, just with
the arithmetic done automatically. This progress reflects the underlying pipeline being
functionally complete; the remaining work is making the surface match the physical book
exactly, once reference photos are provided.
