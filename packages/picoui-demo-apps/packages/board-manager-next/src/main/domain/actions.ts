// What is done besides New, Edit and Delete (`../../../../app-kit/AGENTS.md`, "Actions").

import { action, belongsTo, fields, list, longText, text } from 'app-kit';

import { agendaItem, agendaSection, meeting } from './entities.js';

export { approveMinutes, cancel, markHeld, minutesFields, moveItem, recordMinutes, saveSections };

const cancel = action(meeting, 'cancel', {
  confirm: 'critical',
  when: (m) => m.status === 'planned',
  run: () => ({ status: 'cancelled' }),
});

const markHeld = action(meeting, 'markHeld', {
  confirm: true,
  when: (m) => m.status === 'planned',
  run: () => ({ status: 'held' }),
});

const approveMinutes = action(meeting, 'approveMinutes', {
  confirm: true,
  when: (m) => m.status === 'held' && !m.minutesApproved,
  run: () => ({ minutesApproved: true }),
});

// The actions of the agenda tab, with dialogs of its own.

const minutesFields = fields({
  minutes: longText({ rows: 8 }),
  decision: longText({ rows: 3 }),
});

const recordMinutes = action(agendaItem, 'recordMinutes', {
  params: minutesFields,
  // Both named: one left empty is cleared.
  run: (_item, { minutes, decision }) => ({ minutes, decision }),
});

/** Moves an item into a section (none: "Other", or a flat agenda), next to a neighbor of the same section. */
const moveItem = action(agendaItem, 'moveItem', {
  params: fields({
    section: belongsTo(() => agendaSection),
    after: belongsTo(() => agendaItem),
    before: belongsTo(() => agendaItem),
  }),
  run: (item, { section, after, before }, records) => {
    const others = records.all(agendaItem).filter((each) =>
      each.meeting === item.meeting && each.section === section && each.id !== item.id
    );
    const isThere = (id: string | undefined) => others.some((each) => each.id === id);
    const [first] = others;

    if (after !== undefined && isThere(after)) {
      records.move(agendaItem, item.id, { after });
    } else if (before !== undefined && isThere(before)) {
      records.move(agendaItem, item.id, { before });
    } else if (first !== undefined) {
      records.move(agendaItem, item.id, { before: first.id });
    }

    return { section };
  },
});

/** A meeting's sections as they shall be: their order and names; one that is missing is deleted, its items stay. */
const saveSections = action(meeting, 'saveSections', {
  params: fields({
    // `id`: a section of the meeting; none for a new one.
    sections: list(fields({ id: text(), title: text({ required: true }) })),
  }),
  run: (current, { sections }, records) => {
    const kept = new Set(sections.map((each) => each.id));
    const gone = records.all(agendaSection).filter((each) => each.meeting === current.id && !kept.has(each.id));
    const items = records.all(agendaItem).filter((each) => each.meeting === current.id);
    const firstOther = items.find((each) => each.section === undefined);

    // The items of a deleted section go before those that had none.
    if (firstOther !== undefined) {
      for (const section of gone) {
        for (const item of items.filter((each) => each.section === section.id)) {
          records.move(agendaItem, item.id, { before: firstOther.id });
        }
      }
    }

    records.remove(agendaSection, gone.map((each) => each.id));

    let previous: string | undefined;

    for (const { id, title } of sections) {
      const section = id ?? records.insert(agendaSection, { meeting: current.id, title });

      records.patch(agendaSection, section, { title });

      if (previous !== undefined) {
        records.move(agendaSection, section, { after: previous });
      }

      previous = section;
    }
  },
  changes: [agendaSection, agendaItem],
});
