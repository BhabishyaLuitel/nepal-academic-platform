// School calendar helpers: Bikram Sambat (B.S.) date display and the
// week-based period scheduler that turns a term's teaching window plus the
// school's holidays/events into dated subject periods.
//
// All dates are handled as UTC midnight so that a "day" never shifts with the
// server's time zone.

export type CalendarEventKind = "HOLIDAY" | "EXAM" | "EVENT" | "NATIONAL_DAY" | "INFO";

export type CalendarEventInput = {
  title: string;
  kind: CalendarEventKind;
  startDate: Date;
  endDate: Date;
  /** Grade orders affected; empty = every grade. */
  grades: number[];
  /** True when regular classes do not run for the affected grades. */
  noClass: boolean;
};

export type TeachingWindow = {
  startDate: Date; // first teaching day of the term
  endDate: Date; // last teaching day before the term exam
};

const DAY = 24 * 60 * 60 * 1000;

export function utcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Events that stop regular classes for this grade on this day. */
export function blockingEvents(date: Date, gradeOrder: number, events: CalendarEventInput[]) {
  const t = date.getTime();
  return events.filter(
    (e) =>
      (e.kind === "HOLIDAY" || e.kind === "EXAM" || e.noClass) &&
      (e.grades.length === 0 || e.grades.includes(gradeOrder)) &&
      t >= e.startDate.getTime() &&
      t <= e.endDate.getTime(),
  );
}

export function isTeachingDay(date: Date, gradeOrder: number, window: TeachingWindow, events: CalendarEventInput[]) {
  if (date < window.startDate || date > window.endDate) return false;
  if (date.getUTCDay() === 6) return false; // Saturday: weekly holiday in Nepal
  return blockingEvents(date, gradeOrder, events).length === 0;
}

/**
 * Week-based schedule: every school week (Sunday–Friday) gives a grade two
 * periods of the subject — one in the first half of the week (Sun–Tue) and one
 * in the second half (Wed–Fri), each on the first day of that half that is a
 * teaching day for the grade. A half-week with no teaching day gives no period.
 * Teachers can move any date afterwards; this is only the default.
 */
export function weeklySlots(
  gradeOrder: number,
  window: TeachingWindow,
  events: CalendarEventInput[],
  periodsPerWeek = 2,
): Date[] {
  const halves = periodsPerWeek === 1 ? [[0, 1, 2, 3, 4, 5]] : [[0, 1, 2], [3, 4, 5]];
  const slots: Date[] = [];
  // Back up to the Sunday of the week the window starts in.
  let weekStart = addDays(window.startDate, -window.startDate.getUTCDay());
  while (weekStart <= window.endDate) {
    for (const half of halves) {
      for (const offset of half) {
        const day = addDays(weekStart, offset);
        if (isTeachingDay(day, gradeOrder, window, events)) {
          slots.push(day);
          break;
        }
      }
    }
    weekStart = addDays(weekStart, 7);
  }
  return slots;
}

// ---------------------------------------------------------------------------
// Bikram Sambat display. Only the months confirmed from the school's printed
// 2083 academic calendar are listed; other dates fall back to A.D. only.
// ---------------------------------------------------------------------------

const BS_MONTH_STARTS: { year: number; month: string; start: string; days: number }[] = [
  { year: 2083, month: "Kartik", start: "2026-10-18", days: 30 },
  { year: 2083, month: "Mangsir", start: "2026-11-17", days: 29 },
  { year: 2083, month: "Poush", start: "2026-12-16", days: 30 },
  { year: 2083, month: "Magh", start: "2027-01-15", days: 29 },
  { year: 2083, month: "Falgun", start: "2027-02-13", days: 30 },
  { year: 2083, month: "Chaitra", start: "2027-03-15", days: 30 },
];

export function toBS(date: Date): { year: number; month: string; day: number } | null {
  for (const m of BS_MONTH_STARTS) {
    const start = utcDate(m.start);
    const diff = Math.round((date.getTime() - start.getTime()) / DAY);
    if (diff >= 0 && diff < m.days) return { year: m.year, month: m.month, day: diff + 1 };
  }
  return null;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const AD_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** e.g. "Sun, Mangsir 20 (6 Dec)"; A.D. only when the B.S. month isn't known. */
export function formatSchoolDate(date: Date | null | undefined, opts: { weekday?: boolean } = {}): string {
  if (!date) return "—";
  const ad = `${date.getUTCDate()} ${AD_MONTHS[date.getUTCMonth()]}`;
  const wd = opts.weekday === false ? "" : `${WEEKDAYS[date.getUTCDay()]}, `;
  const bs = toBS(date);
  return bs ? `${wd}${bs.month} ${bs.day} (${ad})` : `${wd}${ad} ${date.getUTCFullYear()}`;
}

/** Today's date in Nepal (UTC+5:45), as UTC midnight, for "past / upcoming" comparisons. */
export function todayUTC(): Date {
  const nepalNow = new Date(Date.now() + (5 * 60 + 45) * 60 * 1000);
  return utcDate(nepalNow.toISOString().slice(0, 10));
}

/** Calendar slots left in a window, counting only days from `from` on. */
export function remainingSlots(
  gradeOrder: number,
  window: TeachingWindow,
  events: CalendarEventInput[],
  from: Date,
): Date[] {
  const startDate = window.startDate > from ? window.startDate : from;
  if (startDate > window.endDate) return [];
  return weeklySlots(gradeOrder, { startDate, endDate: window.endDate }, events);
}
