import { agendaItem } from '../domain/agenda.js';
import { board } from '../domain/board.js';
import { domain } from '../domain/domain.js';
import { meeting } from '../domain/meeting.js';
import { membership } from '../domain/membership.js';
import { ItemDuration } from '../domain/values.js';
import { onCreate, onSave } from './user.js';

export { rules };

// The item an agenda ends with: a new one goes before it.
const LAST_ITEM = 'Any other business';

const rules = [
  // Who joins a board does so today.
  onCreate(domain, membership, async ({ record, tx }) => {
    await tx.update(membership, record.id, { since: domain.today() });
  }),

  // A new meeting has the items of every meeting, by the board's chair.
  onCreate(domain, meeting, async ({ record, tx }) => {
    const { chair } = await tx.get(board, record.board);

    const add = (title: string, minutes: number) =>
      tx.create(agendaItem, {
        meeting: record.id,
        title,
        duration: ItemDuration.of(minutes),
        presenter: chair,
      });

    await add('Opening and adoption of the agenda', 5);
    await add('Approval of the minutes of the last meeting', 5);
    await add(LAST_ITEM, 10);
  }),

  // An item that is new or got another section goes to the section's end; without a section, before the last item.
  onSave(domain, agendaItem, async ({ record, before, tx }) => {
    if (before !== undefined && before.section === record.section) {
      return;
    }

    const { records } = await tx.find(agendaItem, {
      where: { meeting: record.meeting, section: record.section ?? { empty: true } },
    });

    const last = records.findLast((each) => each.id !== record.id);

    if (last !== undefined) {
      const isLast = record.section === undefined && last.title === LAST_ITEM;

      await tx.move(agendaItem, record.id, isLast ? { before: last.id } : { after: last.id });
    }
  }),
];
