import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CasMasthead } from "@/components/assessment/cas-masthead";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";
import { TapRow } from "@/components/ui/tap-row";
import { parseOverview } from "@/lib/curriculum";
import { ACHIEVEMENT_LEVELS } from "@/lib/grading";

type SearchParams = Promise<{
  gradeId?: string;
  subjectId?: string;
  unitId?: string;
}>;

const levelName = (level: number) => `${level} ${ACHIEVEMENT_LEVELS.find((l) => l.level === level)!.label}`;

const gradeNumber = (name: string) => Number(name.replace(/\D/g, "")) || 0;

function Section({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="cas-card px-4" open={open}>
      <summary className="flex min-h-14 items-center text-base font-medium">
        {title}
      </summary>
      <div className="space-y-2 pb-4 text-[15px] leading-6 text-[color:var(--cas-ink-dim)]">{children}</div>
    </details>
  );
}

export default async function CurriculumBrowserPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { gradeId, subjectId, unitId } = await searchParams;

  const grades = (await prisma.curriculumGrade.findMany()).sort((a, b) => gradeNumber(a.name) - gradeNumber(b.name));
  const selectedGrade = gradeId ? grades.find((g) => g.id === gradeId) : undefined;

  const subjects = selectedGrade
    ? await prisma.curriculumSubject.findMany({
        where: { curriculumGradeId: selectedGrade.id },
        orderBy: { name: "asc" },
      })
    : [];
  const selectedSubject = subjectId ? subjects.find((s) => s.id === subjectId) : undefined;
  const overview = parseOverview(selectedSubject?.overview);

  const [units, rubrics] = selectedSubject
    ? await Promise.all([
        prisma.curriculumUnit.findMany({
          where: { curriculumSubjectId: selectedSubject.id },
          orderBy: { order: "asc" },
          include: { _count: { select: { learningAchievements: true, topics: true } } },
        }),
        prisma.rubric.findMany({
          where: { curriculumSubjectId: selectedSubject.id, curriculumUnitId: null },
          include: { criteria: { orderBy: { order: "asc" } } },
          orderBy: { order: "asc" },
        }),
      ])
    : [[], []];
  const selectedUnit = unitId ? units.find((u) => u.id === unitId) : undefined;
  const termByUnit = new Map(overview?.scope.map((s) => [s.unit, s.term]) ?? []);

  const unitDetail = selectedUnit
    ? await prisma.curriculumUnit.findUnique({
        where: { id: selectedUnit.id },
        include: {
          topics: { orderBy: { order: "asc" } },
          learningOutcomes: { orderBy: { code: "asc" } },
          competencies: true,
          learningAchievements: { include: { skillArea: true }, orderBy: { skillArea: { order: "asc" } } },
          customRubrics: {
            where: { createdByTeacherId: null },
            include: { criteria: { orderBy: { order: "asc" } } },
          },
        },
      })
    : null;

  const gradeHref = (id: string) => `/teacher/curriculum?gradeId=${id}`;
  const subjectHref = (id: string) => `/teacher/curriculum?gradeId=${selectedGrade!.id}&subjectId=${id}`;
  const unitHref = (id: string) =>
    `/teacher/curriculum?gradeId=${selectedGrade!.id}&subjectId=${selectedSubject!.id}&unitId=${id}`;

  const unitName = (u: { order: number; title: string; theoryPeriods: number | null }) =>
    u.theoryPeriods != null ? `Unit ${u.order}: ${u.title}` : u.title;

  // One step per screen, so on a phone what you just tapped is always at the top.
  const crumbs: Crumb[] = [{ label: "Curriculum", href: "/teacher/curriculum" }];
  if (selectedGrade) crumbs.push({ label: selectedGrade.name, href: gradeHref(selectedGrade.id) });
  if (selectedSubject) crumbs.push({ label: selectedSubject.name, href: subjectHref(selectedSubject.id) });
  if (unitDetail) crumbs.push({ label: unitName(unitDetail) });

  const unitIndex = unitDetail ? units.findIndex((u) => u.id === unitDetail.id) : -1;
  const prevUnit = unitIndex > 0 ? units[unitIndex - 1] : undefined;
  const nextUnit = unitIndex >= 0 && unitIndex < units.length - 1 ? units[unitIndex + 1] : undefined;

  return (
    <div className="cas-theme">
      {selectedGrade && <Breadcrumbs items={crumbs} />}

      {/* Step 1 and 2: choose a class, then a subject */}
      {!selectedSubject && (
        <>
          <CasMasthead
            title={selectedGrade ? selectedGrade.name : "Curriculum"}
            subtitle={selectedGrade ? "Choose a subject." : "Choose a class to see what it learns."}
          />

          <nav aria-label="Classes" className="mt-6 flex flex-wrap gap-2">
            {grades.map((grade) => (
              <Link
                key={grade.id}
                href={gradeHref(grade.id)}
                aria-current={selectedGrade?.id === grade.id ? "page" : undefined}
                className="chip"
              >
                {grade.name}
              </Link>
            ))}
          </nav>

          {selectedGrade && (
            <div className="mt-6">
              <h2 className="mb-3 text-lg font-medium">Subjects in {selectedGrade.name}</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {subjects.map((subject) => (
                  <TapRow key={subject.id} href={subjectHref(subject.id)} title={subject.name} />
                ))}
                {subjects.length === 0 && (
                  <p className="text-sm text-[color:var(--cas-ink-faint)]">
                    No curriculum loaded for {selectedGrade.name} yet.
                  </p>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Step 3: the subject — its units first, background reading after */}
      {selectedSubject && selectedGrade && !unitDetail && (
        <>
          <CasMasthead
            eyebrow={selectedGrade.name}
            title={selectedSubject.name}
            subtitle="Tap a unit to see what to teach and how to assess it."
          />

          <div className="mt-6">
            <h2 className="mb-3 text-lg font-medium">Units</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {units.map((unit) => {
                const contentLabel = unit.theoryPeriods != null
                  ? `${unit.theoryPeriods} theory + ${unit.practicalPeriods} practical periods`
                  : unit._count.learningAchievements
                    ? `${unit._count.learningAchievements} skill areas`
                    : unit._count.topics
                      ? `${unit._count.topics} topics`
                      : "No content yet";
                const term = termByUnit.get(unit.order);
                return (
                  <TapRow
                    key={unit.id}
                    href={unitHref(unit.id)}
                    title={unitName(unit)}
                    detail={term ? `${contentLabel} · ${term}` : contentLabel}
                  />
                );
              })}
              {units.length === 0 && (
                <p className="text-sm text-[color:var(--cas-ink-faint)]">No units loaded for this subject yet.</p>
              )}
            </div>
          </div>

          {overview && (
            <div className="mt-8 space-y-3">
              <h2 className="text-lg font-medium">About this subject</h2>
              <Section title="Introduction">
                {overview.introduction.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                <p>
                  <span className="font-medium text-[color:var(--cas-ink)]">Time:</span>{" "}
                  {overview.time.periodsPerWeek} periods a week × {overview.time.minutesPerPeriod} minutes ·{" "}
                  {overview.time.theory} theory + {overview.time.practical} practical periods in the units.
                </p>
              </Section>

              <Section title="Grade competencies">
                <ol className="list-decimal space-y-1 pl-5">
                  {overview.competencies.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ol>
              </Section>

              <Section title="Scope and sequence">
                <div className="overflow-x-auto">
                  <table className="cas-table" style={{ minWidth: 720 }}>
                    <thead>
                      <tr>
                        <th>Unit</th>
                        <th>Strand</th>
                        <th>Theory</th>
                        <th>Practical</th>
                        <th>Term (2083)</th>
                        <th>What students make</th>
                      </tr>
                    </thead>
                    <tbody>
                      {units.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <Link href={unitHref(u.id)} className="text-link">
                              {u.order}. {u.title}
                            </Link>
                          </td>
                          <td>{u.strand ?? "—"}</td>
                          <td>{u.theoryPeriods ?? "—"}</td>
                          <td>{u.practicalPeriods ?? "—"}</td>
                          <td>{termByUnit.get(u.order) ?? "—"}</td>
                          <td>{u.product ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="font-medium" colSpan={2}>Total</td>
                        <td>{units.reduce((n, u) => n + (u.theoryPeriods ?? 0), 0)}</td>
                        <td>{units.reduce((n, u) => n + (u.practicalPeriods ?? 0), 0)}</td>
                        <td colSpan={2}></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Section>

              <Section title="Learning facilitation">
                <ul className="list-disc space-y-1 pl-5">
                  {overview.facilitation.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </Section>

              <Section title="Evaluation method">
                <p className="font-medium text-[color:var(--cas-ink)]">{overview.evaluation.summary}</p>
                <div className="overflow-x-auto">
                  <table className="cas-table">
                    <thead>
                      <tr>
                        <th>Component</th>
                        <th>Share</th>
                        <th>How</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.evaluation.components.map((c) => (
                        <tr key={c.name}>
                          <td className="font-medium text-[color:var(--cas-ink)]">{c.name}</td>
                          <td>{c.share}</td>
                          <td>{c.detail}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="pt-2 font-medium text-[color:var(--cas-ink)]">Steps</p>
                <ol className="list-decimal space-y-1 pl-5">
                  {overview.evaluation.process.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ol>
                <p className="pt-2 font-medium text-[color:var(--cas-ink)]">Assessment tools</p>
                <ul className="list-disc space-y-1 pl-5">
                  {overview.evaluation.tools.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
                <p className="pt-2 font-medium text-[color:var(--cas-ink)]">Remedial support and extension</p>
                <ul className="list-disc space-y-1 pl-5">
                  {overview.evaluation.remedial.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </Section>

              {overview.examBlueprints && (
                <Section title="Terminal exam blueprint">
                  {overview.examBlueprints.map((b) => (
                    <div key={b.term} className="pb-3">
                      <p className="font-medium text-[color:var(--cas-ink)]">
                        {b.term} examination — {b.fullMarks} full marks
                      </p>
                      <p>Covers: {b.units}</p>
                      <div className="mt-2 overflow-x-auto">
                        <table className="cas-table">
                          <thead>
                            <tr>
                              <th>Section</th>
                              <th>Marks</th>
                              <th>Questions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {b.sections.map((s) => (
                              <tr key={s.section}>
                                <td>{s.section}</td>
                                <td>{s.marks}</td>
                                <td>{s.detail}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </Section>
              )}

              <Section title="Notes and assumptions">
                <ul className="list-disc space-y-1 pl-5">
                  {overview.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </Section>
            </div>
          )}

          {rubrics.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-3 text-lg font-medium">Core rubrics for {selectedSubject.name}</h2>
              <p className="mb-3 text-[15px] leading-6 text-[color:var(--cas-ink-dim)]">
                Ready-made rubrics you can score under a student&apos;s Marks &rarr; Rubrics tab. Shown here
                for reference.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {rubrics.map((rubric) => (
                  <div key={rubric.id} className="cas-card p-4">
                    <p className="font-medium text-[color:var(--cas-ink)]">{rubric.title}</p>
                    <p className="mt-1 text-[15px] leading-6 text-[color:var(--cas-ink-dim)]">{rubric.description}</p>
                    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-[color:var(--cas-ink-dim)]">
                      {rubric.criteria.map((criterion) => (
                        <li key={criterion.id}>{criterion.name}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Step 4: one unit, on its own screen */}
      {unitDetail && selectedSubject && selectedGrade && (
        <>
          <CasMasthead
            eyebrow={`${selectedGrade.name} · ${selectedSubject.name}`}
            title={unitName(unitDetail)}
          />

          <div className="cas-card mt-4 p-4 sm:p-6">
            {(unitDetail.strand || unitDetail.product || unitDetail.theoryPeriods != null) && (
              <dl className="grid gap-1 text-[15px] leading-6 text-[color:var(--cas-ink-dim)] sm:grid-cols-[10rem_1fr]">
                {unitDetail.strand && (<><dt className="font-medium">Strand</dt><dd className="mb-2 sm:mb-0">{unitDetail.strand}</dd></>)}
                {unitDetail.theoryPeriods != null && (
                  <><dt className="font-medium">Periods</dt><dd className="mb-2 sm:mb-0">{unitDetail.theoryPeriods} theory + {unitDetail.practicalPeriods} practical</dd></>
                )}
                {termByUnit.get(unitDetail.order) && (<><dt className="font-medium">Term</dt><dd className="mb-2 sm:mb-0">{termByUnit.get(unitDetail.order)}</dd></>)}
                {unitDetail.product && (<><dt className="font-medium">Students make</dt><dd>{unitDetail.product}</dd></>)}
              </dl>
            )}

            {unitDetail.learningOutcomes.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-3 text-lg font-medium">Learning outcomes</h3>
                <ul className="space-y-2 text-[15px] leading-6 text-[color:var(--cas-ink-dim)]">
                  {unitDetail.learningOutcomes.map((outcome) => (
                    <li key={outcome.id}>
                      {outcome.code && <span className="mr-2 font-medium text-[color:var(--cas-ink)]">{outcome.code}</span>}
                      {outcome.description}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {unitDetail.topics.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-3 text-lg font-medium">Period-by-period topics</h3>
                <ol className="list-decimal space-y-1 pl-5 text-[15px] leading-6 text-[color:var(--cas-ink-dim)]">
                  {unitDetail.topics.map((topic) => (
                    <li key={topic.id}>
                      {topic.title}
                      {topic.kind && <span className="ml-2 text-sm text-[color:var(--cas-ink-dim)]">{topic.kind}</span>}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {unitDetail.learningAchievements.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-3 text-lg font-medium">Continuous assessment (CAS register)</h3>
                <ul className="space-y-2 text-sm">
                  {unitDetail.learningAchievements.map((achievement) => (
                    <li key={achievement.id} className="rounded-md border border-[color:var(--cas-border-strong)] p-3">
                      <p className="font-medium text-[color:var(--cas-ink)]">{achievement.skillArea.name}</p>
                      <p className="mt-1 text-[color:var(--cas-ink-dim)]">{achievement.description}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {unitDetail.customRubrics.map((rubric) => (
              <div key={rubric.id} className="mt-5">
                <h3 className="mb-1 text-lg font-medium">{rubric.title}</h3>
                <p className="mb-2 text-[15px] leading-6 text-[color:var(--cas-ink-dim)]">{rubric.description}</p>

                {/* Phone: one card per criterion, levels stacked — no sideways scrolling */}
                <div className="space-y-2 sm:hidden">
                  {rubric.criteria.map((c) => (
                    <div key={c.id} className="rounded-md border border-[color:var(--cas-border-strong)] p-3 text-sm">
                      <p className="font-medium text-[color:var(--cas-ink)]">{c.name}</p>
                      <dl className="mt-2 space-y-1 text-[color:var(--cas-ink-dim)]">
                        <div><dt className="inline font-medium text-[color:var(--cas-ink)]">{levelName(4)}: </dt><dd className="inline">{c.level4}</dd></div>
                        <div><dt className="inline font-medium text-[color:var(--cas-ink)]">{levelName(3)}: </dt><dd className="inline">{c.level3}</dd></div>
                        <div><dt className="inline font-medium text-[color:var(--cas-ink)]">{levelName(2)}: </dt><dd className="inline">{c.level2}</dd></div>
                        <div><dt className="inline font-medium text-[color:var(--cas-ink)]">{levelName(1)}: </dt><dd className="inline">{c.level1}</dd></div>
                      </dl>
                    </div>
                  ))}
                </div>

                {/* Computer: the familiar rubric grid */}
                <div className="cas-card hidden overflow-x-auto sm:block">
                  <table className="cas-table" style={{ minWidth: 720 }}>
                    <thead>
                      <tr>
                        <th>Criterion</th>
                        <th>{levelName(4)}</th>
                        <th>{levelName(3)}</th>
                        <th>{levelName(2)}</th>
                        <th>{levelName(1)}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rubric.criteria.map((c) => (
                        <tr key={c.id}>
                          <td className="font-medium text-[color:var(--cas-ink)]">{c.name}</td>
                          <td className="text-[color:var(--cas-ink-dim)]">{c.level4}</td>
                          <td className="text-[color:var(--cas-ink-dim)]">{c.level3}</td>
                          <td className="text-[color:var(--cas-ink-dim)]">{c.level2}</td>
                          <td className="text-[color:var(--cas-ink-dim)]">{c.level1}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            {unitDetail.competencies.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-3 text-lg font-medium">Competencies</h3>
                <ul className="list-disc space-y-1 pl-5 text-[15px] leading-6 text-[color:var(--cas-ink-dim)]">
                  {unitDetail.competencies.map((competency) => (
                    <li key={competency.id}>{competency.description}</li>
                  ))}
                </ul>
              </div>
            )}

            {unitDetail.learningAchievements.length === 0 &&
              unitDetail.topics.length === 0 &&
              unitDetail.learningOutcomes.length === 0 &&
              unitDetail.competencies.length === 0 && (
                <p className="mt-4 text-sm text-[color:var(--cas-ink-faint)]">
                  No content has been loaded for this unit yet.
                </p>
              )}
          </div>

          {/* Move between units without going back to the list */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            {prevUnit ? (
              <Link href={unitHref(prevUnit.id)} className="cas-card flex min-h-14 items-center gap-2 p-3 text-sm">
                <ChevronLeft size={18} aria-hidden="true" className="shrink-0 text-[color:var(--cas-ink-faint)]" />
                <span>
                  <span className="block text-sm text-[color:var(--cas-ink-dim)]">Previous</span>
                  <span className="font-medium text-[color:var(--cas-ink)]">{unitName(prevUnit)}</span>
                </span>
              </Link>
            ) : (
              <span />
            )}
            {nextUnit && (
              <Link href={unitHref(nextUnit.id)} className="cas-card flex min-h-14 items-center justify-end gap-2 p-3 text-right text-sm">
                <span>
                  <span className="block text-sm text-[color:var(--cas-ink-dim)]">Next</span>
                  <span className="font-medium text-[color:var(--cas-ink)]">{unitName(nextUnit)}</span>
                </span>
                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-[color:var(--cas-ink-faint)]" />
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
