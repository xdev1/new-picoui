// What is done besides New, Edit and Delete (`../../../../domain-spec/AGENTS.md`, "Actions").

import { action } from 'domain-spec';

import { meeting } from './entities.js';

export { approveMinutes, cancel, markHeld };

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
