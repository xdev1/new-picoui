import { domainFor, longText } from 'domain-spec';

import { meeting } from './meeting.js';
import { model } from './model.js';

export { approveMinutes, cancel, markHeld };

const { action } = domainFor(model);

const cancel = action(meeting, 'cancel', {
  params: { reason: longText({ required: true }) },
  when: ({ status }) => status.is === 'planned',
});

const markHeld = action(meeting, 'markHeld', { when: ({ status }) => status.is === 'planned' });

const approveMinutes = action(meeting, 'approveMinutes', {
  when: ({ status }) => status.is === 'held' && status.minutes === 'draft',
});
