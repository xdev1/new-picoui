// What the business does by itself (`../../../../domain-spec/AGENTS.md`, "The rules").

import type { EntityRules, RecordStore } from 'domain-spec';
import { computedValues, entityFilters, onSave } from 'domain-spec';

import { agendaItem, board, meeting, membership, person, roles } from './entities.js';

export { rules };

// The item an agenda ends with: a new one goes before it.
const LAST_ITEM = 'Any other business';

// How long a meeting takes, by its items.
const durationOf = (record: { readonly id: string }, records: RecordStore) =>
  records.all(agendaItem).reduce((sum, each) => (each.meeting === record.id ? sum + each.duration : sum), 0);

const isBeforeToday = (time: Temporal.PlainDateTime) =>
  Temporal.PlainDate.compare(time, Temporal.Now.plainDateISO()) < 0;

/** The computed values, the filters, and what a save brings along. */
const rules: readonly EntityRules[] = [
  computedValues(person, {
    boards: (record, records) =>
      records.all(membership).flatMap((each) => (each.person === record.id ? [each.board] : [])),
    roles: (record, records) =>
      roles.filter((role) => records.all(membership).some((each) => each.person === record.id && each.role === role)),
  }),
  computedValues(board, {
    chair: (record, records) =>
      records.all(membership).find((each) => each.board === record.id && each.role === 'chair')?.person,
    nextMeeting: (record, records) =>
      records
        .all(meeting)
        .filter((each) => each.board === record.id && each.status === 'planned' && !isBeforeToday(each.start))
        .map((each) => each.start)
        .sort(Temporal.PlainDateTime.compare)[0],
  }),
  computedValues(meeting, {
    minutes: (record) => (record.status !== 'held' ? undefined : record.minutesApproved ? 'approved' : 'draft'),
    duration: durationOf,
    end: (record, records) => record.start.add({ minutes: durationOf(record, records) }),
  }),
  computedValues(agendaItem, {
    recorded: (record) => record.minutes !== undefined || record.decision !== undefined,
  }),
  computedValues(membership, {
    organization: (record, records) => records.get(person, record.person)?.organization,
    email: (record, records) => records.get(person, record.person)?.email,
  }),
  entityFilters(person, {
    notOnBoard: (record, value, records) =>
      !records.all(membership).some((each) => each.person === record.id && each.board === value),
  }),
  entityFilters(meeting, {
    attendee: (record, value, records) =>
      records.all(membership).some((each) => each.person === value && each.board === record.board),
  }),
  // Who joins a board does so today.
  onSave(membership, (_record, before) => before === undefined ? { since: Temporal.Now.plainDateISO() } : undefined),
  // A new meeting has the items of every meeting, by the board's chair.
  onSave(meeting, (record, before, records) => {
    if (before !== undefined) {
      return;
    }

    const chair = records.all(membership).find((each) => each.board === record.board && each.role === 'chair');
    const presenter = chair === undefined ? {} : { presenter: chair.person };
    const add = (title: string, duration: number) =>
      records.insert(agendaItem, { meeting: record.id, title, duration, ...presenter });

    add('Opening and adoption of the agenda', 5);
    add('Approval of the minutes of the last meeting', 5);
    add(LAST_ITEM, 10);
  }),
  // A new item, and one that got another section, goes to the section's end; without a section, before the last item.
  onSave(agendaItem, (record, before, records) => {
    if (before !== undefined && before.section === record.section) {
      return;
    }

    const last = records.all(agendaItem).findLast((each) =>
      each.meeting === record.meeting && each.section === record.section && each.id !== record.id
    );

    if (last !== undefined) {
      const isLast = record.section === undefined && last.title === LAST_ITEM;

      records.move(agendaItem, record.id, isLast ? { before: last.id } : { after: last.id });
    }
  }),
];
