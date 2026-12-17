// Shree Springdale English Boarding School — Academic Calendar 2083 B.S.
// Transcribed from the printed calendar (Kartik–Chaitra pages, photographed
// 2026-12-06). Baisakh–Ashwin pages were not provided, so Terms 1 and 2 have
// no dates here.
//
// Assumptions (the printed calendar does not say):
//  - "Primary" = Grades 1–5, "Secondary" = Grades 6–10.
//  - Single-day school events (hike, quiz, sports meet, picnic…) replace
//    regular classes for the grades taking part.
//  - "National Day" entries are school days unless the calendar also lists
//    them under Holidays — except Saraswati Puja, which is observed at school.

import type { CalendarEventKind } from "../../lib/school-calendar";

export type TermDef = {
  order: number;
  name: string;
  startDate?: string; // first teaching day
  endDate?: string; // last teaching day before the exam
  examStart?: string;
  examEnd?: string;
  resultDate?: string;
};

export type EventDef = {
  title: string;
  bs: string; // as printed, for reference
  kind: CalendarEventKind;
  start: string;
  end?: string;
  grades?: number[];
  noClass?: boolean;
};

export const ACADEMIC_YEAR_2083 = {
  name: "2083 B.S.",
  startDate: "2026-04-14",
  endDate: "2027-04-13",
};

export const TERMS_2083: TermDef[] = [
  { order: 1, name: "First Term" },
  { order: 2, name: "Second Term", resultDate: "2026-10-31" },
  {
    order: 3,
    name: "Third Term",
    startDate: "2026-10-27", // Kartik 10, school resumes after Dashain
    endDate: "2026-12-31", // Poush 16
    examStart: "2027-01-01", // Poush 17
    examEnd: "2027-01-10", // Poush 26
    resultDate: "2027-01-23", // Magh 9
  },
  {
    order: 4,
    name: "Final Term",
    startDate: "2027-01-18", // Magh 4, after winter vacation
    endDate: "2027-03-27", // Chaitra 13
    examStart: "2027-03-28", // Chaitra 14
    examEnd: "2027-04-05", // Chaitra 22
    resultDate: "2027-04-10", // Chaitra 28
  },
];

const PRIMARY = [1, 2, 3, 4, 5];
const SECONDARY = [6, 7, 8, 9, 10];

export const EVENTS_2083: EventDef[] = [
  // Kartik
  { title: "Dashain holiday", bs: "Kartik 1–9", kind: "HOLIDAY", start: "2026-10-18", end: "2026-10-26" },
  { title: "School resumes", bs: "Kartik 10", kind: "INFO", start: "2026-10-27" },
  { title: "Hike (Primary)", bs: "Kartik 13", kind: "EVENT", start: "2026-10-30", grades: PRIMARY, noClass: true },
  { title: "Second Term result", bs: "Kartik 14", kind: "INFO", start: "2026-10-31" },
  { title: "Tihar programme", bs: "Kartik 20", kind: "EVENT", start: "2026-11-06", noClass: true },
  { title: "Tihar holiday", bs: "Kartik 23–27", kind: "HOLIDAY", start: "2026-11-09", end: "2026-11-13" },
  { title: "School resumes", bs: "Kartik 29", kind: "INFO", start: "2026-11-15" },
  // Mangsir
  { title: "Quiz (Primary)", bs: "Mangsir 4", kind: "EVENT", start: "2026-11-20", grades: PRIMARY, noClass: true },
  { title: "Trek (Secondary)", bs: "Mangsir 6–13", kind: "EVENT", start: "2026-11-22", end: "2026-11-29", grades: SECONDARY, noClass: true },
  { title: "Spelling Bee (Primary)", bs: "Mangsir 11", kind: "EVENT", start: "2026-11-27", grades: PRIMARY, noClass: true },
  { title: "Debate (Secondary)", bs: "Mangsir 18", kind: "EVENT", start: "2026-12-04", grades: SECONDARY, noClass: true },
  { title: "PTM (Grades 1 & 2)", bs: "Mangsir 19", kind: "INFO", start: "2026-12-05", grades: [1, 2] },
  { title: "Sports Meet", bs: "Mangsir 24–25", kind: "EVENT", start: "2026-12-10", end: "2026-12-11", noClass: true },
  { title: "PTM (Grades 3 & 4)", bs: "Mangsir 26", kind: "INFO", start: "2026-12-12", grades: [3, 4] },
  { title: "Last Sunday", bs: "Mangsir 27", kind: "HOLIDAY", start: "2026-12-13" },
  // Poush
  { title: "Chess (All)", bs: "Poush 3", kind: "EVENT", start: "2026-12-18", noClass: true },
  { title: "PTM (Grades 5 to 7)", bs: "Poush 4", kind: "INFO", start: "2026-12-19", grades: [5, 6, 7] },
  { title: "Yomari Punhi", bs: "Poush 9", kind: "HOLIDAY", start: "2026-12-24" },
  { title: "Christmas", bs: "Poush 10", kind: "NATIONAL_DAY", start: "2026-12-25" },
  { title: "Exam preparation day", bs: "Poush 15", kind: "HOLIDAY", start: "2026-12-30" },
  { title: "Third Term Examination", bs: "Poush 17–26", kind: "EXAM", start: "2027-01-01", end: "2027-01-10" },
  { title: "Math Race (Primary)", bs: "Poush 24", kind: "EVENT", start: "2027-01-08", grades: PRIMARY },
  { title: "Prithvi Jayanti", bs: "Poush 27", kind: "NATIONAL_DAY", start: "2027-01-11" },
  { title: "Winter vacation", bs: "Poush 27 – Magh 3", kind: "HOLIDAY", start: "2027-01-11", end: "2027-01-17" },
  // Magh
  { title: "Spelling (Secondary)", bs: "Magh 8", kind: "EVENT", start: "2027-01-22", grades: SECONDARY, noClass: true },
  { title: "Third Term result", bs: "Magh 9", kind: "INFO", start: "2027-01-23" },
  { title: "Pre-SEE", bs: "Magh 14", kind: "EXAM", start: "2027-01-28", grades: [10] },
  { title: "Martyrs' Day", bs: "Magh 16", kind: "NATIONAL_DAY", start: "2027-01-30" },
  { title: "Pre-BLE", bs: "Magh 20", kind: "EXAM", start: "2027-02-03", grades: [8] },
  { title: "Shivajee Memorial Day / Parents' Day", bs: "Magh 23", kind: "EVENT", start: "2027-02-06" },
  { title: "Sonam Lhosar", bs: "Magh 24", kind: "HOLIDAY", start: "2027-02-07" },
  { title: "Saraswati Puja", bs: "Magh 28", kind: "NATIONAL_DAY", start: "2027-02-11", noClass: true },
  { title: "Excursion", bs: "Magh 29", kind: "EVENT", start: "2027-02-12", noClass: true },
  // Falgun
  { title: "PTM (Grades 8 to 10)", bs: "Falgun 1", kind: "INFO", start: "2027-02-13", grades: [8, 9, 10] },
  { title: "Democracy Day", bs: "Falgun 7", kind: "HOLIDAY", start: "2027-02-19" },
  { title: "PTM (Pre-primary)", bs: "Falgun 8", kind: "INFO", start: "2027-02-20", grades: [0] },
  { title: "Picnic", bs: "Falgun 14", kind: "EVENT", start: "2027-02-26", noClass: true },
  { title: "Shivaratri", bs: "Falgun 22", kind: "HOLIDAY", start: "2027-03-06" },
  { title: "Last Sunday", bs: "Falgun 23", kind: "HOLIDAY", start: "2027-03-07" },
  { title: "Women's Day", bs: "Falgun 24", kind: "HOLIDAY", start: "2027-03-08" },
  // Chaitra
  { title: "Fagu Purnima", bs: "Chaitra 7", kind: "HOLIDAY", start: "2027-03-21" },
  { title: "Exam preparation day", bs: "Chaitra 12", kind: "HOLIDAY", start: "2027-03-26" },
  { title: "Final Examination", bs: "Chaitra 14–22", kind: "EXAM", start: "2027-03-28", end: "2027-04-05" },
  { title: "Ghodejatra", bs: "Chaitra 23", kind: "NATIONAL_DAY", start: "2027-04-06" },
  { title: "Final Term result", bs: "Chaitra 28", kind: "INFO", start: "2027-04-10" },
];
