// What is done besides New, Edit and Delete (`../../../../domain-spec/AGENTS.md`, "Actions").

import { action, fields, longText } from 'domain-spec';

import { agendaItem, meeting } from './entities.js';

export { approveMinutes, cancel, markHeld, recordMinutes };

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

const recordMinutes = action(agendaItem, 'recordMinutes', {
  params: fields({
    minutes: longText({ rows: 8 }),
    decision: longText({ rows: 3 }),
  }),
  // Both named: one left empty is cleared.
  run: (_item, { minutes, decision }) => ({ minutes, decision }),
});
