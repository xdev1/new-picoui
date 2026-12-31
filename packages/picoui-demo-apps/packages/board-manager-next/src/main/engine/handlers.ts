import { approveMinutes, cancel, markHeld } from '../domain/actions.js';
import { meeting } from '../domain/meeting.js';
import { handle } from './user.js';

export { handlers };

const handlers = [
  handle(cancel, async ({ record, params, tx }) => {
    await tx.update(meeting, record.id, { status: { is: 'cancelled', ...params } });
  }),
  handle(markHeld, async ({ record, tx }) => {
    await tx.update(meeting, record.id, { status: { is: 'held', minutes: 'draft' } });
  }),
  handle(approveMinutes, async ({ record, tx }) => {
    await tx.update(meeting, record.id, { status: { is: 'held', minutes: 'approved' } });
  }),
];
