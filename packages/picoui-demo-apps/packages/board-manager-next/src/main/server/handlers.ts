import { approveMinutes, cancel, markHeld } from '../domain/actions.js';
import { domain } from '../domain/domain.js';
import { meeting } from '../domain/meeting.js';
import { handle } from './user.js';

export { handlers };

const handlers = [
  handle(
    domain,
    cancel,
    ({ record, params, tx }) => tx.update(meeting, record.id, { status: { is: 'cancelled', ...params } }),
  ),
  handle(
    domain,
    markHeld,
    ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'held', minutes: 'draft' } }),
  ),
  handle(
    domain,
    approveMinutes,
    ({ record, tx }) => tx.update(meeting, record.id, { status: { is: 'held', minutes: 'approved' } }),
  ),
];
