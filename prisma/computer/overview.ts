import type { CurriculumOverview, ExamBlueprint } from "../../lib/curriculum";
import { TERM_NAMES } from "../../lib/curriculum";
import type { GradeDef } from "./types";

const TOOLS: Record<number, string> = {
  3: "MS Paint or Tux Paint, Tux Typing or Rapid Typing, ScratchJr (tablet) or Scratch 3 offline",
  4: "Paint, Rapid Typing or Tux Typing, File Explorer, Scratch 3 offline or ScratchJr, a web browser",
  5: "Paint, Rapid Typing, LibreOffice Writer or MS Word, Scratch 3 offline, a web browser and search engine",
  6: "LibreOffice Impress or PowerPoint, a free video editor, Scratch 3 offline, a web browser, a class email account",
  7: "LibreOffice Calc or Excel, GIMP or Paint.NET, MakeCode for micro:bit (offline app), Notepad and a web browser",
};

function blueprint(grade: GradeDef, term: 3 | 4): ExamBlueprint {
  const units = grade.units
    .filter((u) => u.term === term)
    .map((u) => `Unit ${u.order} ${u.title}`)
    .join("; ");
  return {
    term: TERM_NAMES[term],
    units,
    fullMarks: 50,
    sections: [
      { section: "Written — Group A", marks: 10, detail: "10 objective questions × 1 mark: multiple choice, fill in the blanks, true/false, match." },
      { section: "Written — Group B", marks: 10, detail: "5 short-answer questions × 2 marks: define, list, give an example." },
      { section: "Written — Group C", marks: 10, detail: "2 long questions × 5 marks: explain with a diagram, write code, draw a flowchart, or describe steps." },
      { section: "Practical", marks: 15, detail: "One lab task from the term's units, marked with a checklist (process and saved product)." },
      { section: "Viva", marks: 5, detail: "Short oral questions about the practical task." },
    ],
  };
}

export function overviewFor(grade: GradeDef): CurriculumOverview {
  const g = grade.grade;
  const hasExams = g >= 6;
  const lessons = grade.units.flatMap((u) => u.lessons);
  const theory = lessons.filter((l) => l.k === "Th").length;
  const practical = lessons.length - theory;

  return {
    introduction: [
      `This curriculum sets out what students learn in Computer in Grade ${g} at Shree Springdale English Boarding School, Bhaktapur. The Curriculum Development Centre (CDC) publishes no separate Computer curriculum for Grades 1–8; Grades 4–8 learn ICT only as a unit of Science and Technology. This curriculum includes every ICT topic CDC sets for the grade and goes one step deeper, with more hands-on practice.`,
      `It is derived backwards from CDC's Secondary Level Optional Computer Science curriculum (Grade 9: 2080, Grade 10: 2081). Seven strands — computer systems, digital skills, graphics and multimedia, computational thinking and programming, internet and communication, digital citizenship and safety, and web/data/emerging technology — run from Grade 3 to Grade 10, so each grade builds on the one below.`,
      `Every unit ends with something the student makes; that product goes into the student's portfolio and is the main evidence for continuous assessment. ${hasExams ? "Grade " + g + " also sits the school's terminal examinations." : "In line with the 2083 policy for Grades 1–5, Grade " + g + " is assessed through continuous assessment only, without pass/fail labels."}`,
    ],
    competencies: grade.competencies,
    time: { periodsPerWeek: 2, minutesPerPeriod: 40, theory, practical },
    facilitation: [
      "Learn by doing: most periods are practical. Theory periods are short, interactive and linked to a task the same week.",
      "Every period follows the same shape: 'Let's think' (a question from daily life) → teacher demonstration → student practice → quick check and wrap-up.",
      "With one computer for 2–3 students, use driver and navigator roles and swap the mouse every 5–10 minutes so every student practises.",
      "Each student has a folder (Class-Roll) on the lab computer or shared drive and saves every 10 minutes.",
      "Every practical period has an unplugged fallback for power cuts (paper keyboards, paper blocks, printed screens, role play).",
      `Use free tools that work offline: ${TOOLS[g]}.`,
      "Teach safe and healthy use in every unit: posture, breaks, electricity safety, private information and kindness online.",
      "Include every learner: pair less confident students with supportive partners, accept oral answers, and use larger text and mouse settings where needed.",
    ],
    evaluation: {
      summary: hasExams
        ? `Grade ${g} Computer is assessed 50% through continuous assessment (CAS) and 50% through terminal examinations.`
        : `Grade ${g} Computer is assessed 100% through continuous assessment (CAS). There are no terminal exam marks and no pass/fail labels.`,
      components: hasExams
        ? [
            { name: "Continuous assessment (CAS register)", share: "50%", detail: "Every unit has five learning achievements, one for each skill area: Understanding; Listening & Following Instructions; Practical Skill; Vocabulary; Safety & Responsible Use. Each is scored 1–4 (1 Below basic, 2 Basic, 3 Proficient, 4 Advanced)." },
            { name: "Terminal examination", share: "50%", detail: "Each term exam has 50 full marks: written 30 + practical 15 + viva 5. It covers the units taught that term (see the exam blueprint)." },
          ]
        : [
            { name: "Continuous assessment (CAS register)", share: "100%", detail: "Every unit has five learning achievements, one for each skill area: Understanding; Listening & Following Instructions; Practical Skill; Vocabulary; Safety & Responsible Use. Each is scored 1–4 (1 Below basic, 2 Basic, 3 Proficient, 4 Advanced)." },
          ],
      tools: [
        "Unit project rubric (4 criteria × 4 levels) for the product each student makes — attached to every unit.",
        "Classroom & Lab Participation, Oral Task, Written Task, and Project & Practical Work rubrics (the school's four core rubrics, adapted for the computer lab).",
        "Observation and tick-list checks written into each lesson plan ('Assessment' and 'Evidence').",
        "Portfolio of saved files and printouts, one per student.",
        "Self-assessment and peer feedback at the end of each unit.",
      ],
      process: [
        "During the unit, collect evidence every period as listed in the lesson plan.",
        "At the end of the unit, score the student's product with the unit project rubric.",
        "Use the rubric scores and observations to set each of the five learning achievements (1–4) in the CAS register.",
        "Unit percentage = sum of the five scores ÷ 20 × 100. The subject percentage combines all assessed achievements of the year.",
        hasExams
          ? "Subject result = 50% × CAS percentage + 50% × average terminal-exam percentage; the letter grade follows the school's grading scale."
          : "The letter grade follows the school's grading scale; reports describe what the student can do rather than pass/fail.",
      ],
      remedial: [
        "A student at level 1 or 2 on any achievement gets a remedial task within two weeks; the last period of every term is reserved for this.",
        "After support, the new score goes in the 'after support' column of the register, and the register uses the later score.",
        "Students at level 4 get the extension tasks listed in the lesson plans.",
      ],
    },
    examBlueprints: hasExams ? [blueprint(grade, 3), blueprint(grade, 4)] : undefined,
    scope: grade.units.map((u) => ({ unit: u.order, term: TERM_NAMES[u.term] })),
    assumptions: [
      "Time: 2 periods a week of 40 minutes. Periods are dated by week from the school's Academic Calendar 2083 B.S.: one in the first half of the week (Sun–Tue) and one in the second half (Wed–Fri), skipping holidays, exams and event days.",
      "The curriculum was adopted during 2083. Units listed for the First and Second Terms are treated as completed. In 2083 the Third Term units are taught in a condensed form in the 8 periods left from Mangsir 20 to the exam; from 2084 the full unit plans apply. Final Term units are planned period by period. Teachers can move units between terms and re-date the plan; re-dating never moves periods already taught.",
      "'Primary' events on the calendar are taken to mean Grades 1–5 and 'Secondary' Grades 6–10 [to be confirmed by the school].",
    ],
  };
}
