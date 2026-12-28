import type { GroupedRecords, RecordTabProps } from 'app-kit/react';
import { useList, useOrderedList, useTexts } from 'app-kit/react';
import type { ReactElement } from 'react';

import { Badge, Heading, Stack, Text } from 'picoui/react';

import { agendaItem, type meeting, membership } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { MinutesText } from './minutes-text.js';

export { MinutesTab };

/** A held meeting's minutes as one document: every item with its minutes and its decision, below its section. */
function MinutesTab({ record }: RecordTabProps<typeof meeting>): ReactElement | null {
  const t = useText();
  const { locale } = useTexts();
  const agenda = useOrderedList(agendaItem, { where: { meeting: record.id }, group: 'section' });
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
            {part.title !== '' && <Heading level={4}>{part.title}</Heading>}
            {part.items.map((item) => <MinutesItem key={item.record.id} item={item} indented={part.title !== ''} />)}
          </Stack>
        ))}
      </Stack>
    </article>
  );
}

type MinutesItemProps = { item: GroupedRecords<typeof agendaItem>[number]['items'][number]; indented: boolean };

function MinutesItem({ item: { title, record }, indented }: MinutesItemProps) {
  const t = useText();

  return (
    <div className="board-manager-next__minutes-item" data-indented={indented ? '' : undefined}>
      <Text>
        <strong>{title}</strong>
      </Text>
      <MinutesText minutes={record.minutes} />
      {record.decision !== undefined && (
        <Text>
          <em>{t('ownMinutesDecision', { decision: record.decision })}</em>
        </Text>
      )}
    </div>
  );
}
