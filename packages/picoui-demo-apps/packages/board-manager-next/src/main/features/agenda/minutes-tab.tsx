import type { RecordTabProps } from 'app-kit/react';
import { useList, useTexts } from 'app-kit/react';
import type { ReactElement } from 'react';

import { Badge, Heading, Stack, Text } from 'picoui/react';

import { type meeting, membership } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import type { NumberedItem } from './agenda.js';
import { numbered } from './agenda.js';
import { MinutesText } from './minutes-text.js';
import { useAgenda } from './use-agenda.js';

export { MinutesTab };

/** A held meeting's minutes as one document: every item with its minutes and its decision, below its section. */
function MinutesTab({ record }: RecordTabProps<typeof meeting>): ReactElement | null {
  const t = useText();
  const { locale } = useTexts();
  const agenda = useAgenda(record.id);
  const members = useList(membership, { where: { board: record.board } });

  if (record.status !== 'held') {
    return (
      <div className="board-manager-next__document">
        <p className="board-manager-next__muted">
          {t(record.status === 'cancelled' ? 'ownMinutesCancelled' : 'ownMinutesPlanned')}
        </p>
      </div>
    );
  }

  if (agenda === undefined || members.isPending) {
    return null;
  }

  const names = members.records.flatMap((each) => each.refs['person']?.map((ref) => ref.title) ?? []);
  const start = record.start.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const facts = [record.refs['board']?.[0]?.title, start, record.location].filter((each) => each !== undefined);

  return (
    <article className="board-manager-next__document">
      <Stack>
        <div>
          <Heading level={3}>{t('ownMinutesTitle', { title: record.title })}</Heading>
          <p className="board-manager-next__muted">{facts.join(' · ')}</p>
          <p className="board-manager-next__muted">{t('ownMinutesMembers', { names: names.join(', ') })}</p>
          <Badge tone={record.minutesApproved ? 'success' : 'warning'}>
            {t(record.minutesApproved ? 'ownMinutesApproved' : 'ownMinutesDraft')}
          </Badge>
        </div>
        {agenda.map((part) => (
          <Stack key={part.key}>
            {part.number !== '' && (
              <Heading level={4}>{numbered(part.number, part.title ?? t('ownAgendaOther'))}</Heading>
            )}
            {part.items.map((each) => <MinutesItem key={each.item.id} {...each} indented={part.number !== ''} />)}
          </Stack>
        ))}
      </Stack>
    </article>
  );
}

function MinutesItem({ number, item, indented }: NumberedItem & { indented: boolean }) {
  const t = useText();

  return (
    <div className="board-manager-next__minutes-item" data-indented={indented ? '' : undefined}>
      <Text>
        <strong>{numbered(number, item.title)}</strong>
      </Text>
      <MinutesText minutes={item.minutes} />
      {item.decision !== undefined && (
        <Text>
          <em>{t('ownAgendaDecision', { decision: item.decision })}</em>
        </Text>
      )}
    </div>
  );
}
