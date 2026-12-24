export type { DayEntries, Project, ProjectStatus, ProjectTime, TimeEntry };
export { amountOf, billableMinutesOf, dayAfter, daysFrom, entriesByDay, mondayOf, timeByProject, totalOf };

type ProjectStatus = 'active' | 'paused' | 'done';

type Project = {
  id: string;
  name: string;
  /** Left out: a project of our own. */
  client?: string;
  color: string;
  status: ProjectStatus;
  /** What an hour costs, in euros; `0`: not billable. */
  rate: number;
  /** The planned hours; left out: no budget. */
  budget?: number;
  /** All hours so far. */
  tracked: number;
};

type TimeEntry = {
  id: string;
  project: string;
  text: string;
  /** A day (`2026-12-23`). */
  day: string;
  /** From and to on the clock, in minutes since midnight. */
  from: number;
  to: number;
  tag?: string;
  billable: boolean;
};

/** The entries of a day. */
type DayEntries = {
  day: string;
  entries: readonly TimeEntry[];
};

/** How long someone worked on a project, in minutes. */
type ProjectTime = {
  project: Project;
  minutes: number;
};

const dayAfter = (day: string, days: number) => Temporal.PlainDate.from(day).add({ days }).toString();

const mondayOf = (day: string) => dayAfter(day, 1 - Temporal.PlainDate.from(day).dayOfWeek);

/** So many days in a row, from that one on. */
const daysFrom = (first: string, count: number): readonly string[] =>
  Array.from({ length: count }, (_, index) => dayAfter(first, index));

/** The minutes of all these entries. */
const totalOf = (entries: readonly TimeEntry[]) => entries.reduce((sum, { from, to }) => sum + to - from, 0);

const billableMinutesOf = (entries: readonly TimeEntry[]) => totalOf(entries.filter(({ billable }) => billable));

/** What these entries bring in, in euros. */
const amountOf = (entries: readonly TimeEntry[], projects: readonly Project[]) =>
  projects.reduce(
    (sum, { id, rate }) => sum + rate * billableMinutesOf(entries.filter(({ project }) => project === id)) / 60,
    0,
  );

/** The entries by their days, the last day and the last entry first. */
const entriesByDay = (entries: readonly TimeEntry[]): readonly DayEntries[] =>
  [...Map.groupBy(entries, ({ day }) => day)]
    .map(([day, entries]) => ({ day, entries: entries.toSorted((one, other) => other.from - one.from) }))
    .toSorted((one, other) => other.day.localeCompare(one.day));

/** The time per project, in the projects' order; those without any left out. */
const timeByProject = (entries: readonly TimeEntry[], projects: readonly Project[]): readonly ProjectTime[] =>
  projects
    .map((project) => ({ project, minutes: totalOf(entries.filter((entry) => entry.project === project.id)) }))
    .filter(({ minutes }) => minutes > 0);
