import type { AnyEntity, BaseRecord } from 'app-kit';
import { RecordLink } from 'app-kit/react';
import type { ReactElement, ReactNode } from 'react';

import { Avatar, Badge, Card, Column, Columns, Stack } from 'picoui/react';

import { board, meeting, person } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import type { HomeData } from './use-home-data.js';

export { Attention };

const ENTRY_LIMIT = 5;

/** What needs a look: data that is probably incomplete or overdue, each check with its first records as links. */
function Attention({ data }: { data: HomeData }): ReactElement {
  const t = useText();

  return (
    <Columns>
      <Check
        heading={t('ownHomeOverdue')}
        hint={t('ownHomeOverdueHint')}
        entity={meeting}
        records={data.overdue}
        labelOf={(each) => `${each.title} · ${each.refs['board']?.[0]?.title ?? ''}`}
      />
      <Check
        heading={t('ownHomeNoUpcoming')}
        hint={t('ownHomeNoUpcomingHint')}
        entity={board}
        records={data.boardsWithoutMeeting}
        labelOf={(each) => each.name}
      />
      <Check
        heading={t('ownHomeNoChair')}
        hint={t('ownHomeNoChairHint')}
        entity={board}
        records={data.boardsWithoutChair}
        labelOf={(each) => each.name}
      />
      <Check
        heading={t('ownHomeNoOrganization')}
        hint={t('ownHomeNoOrganizationHint')}
        entity={person}
        records={data.peopleWithoutOrganization}
        labelOf={(each) => each.name}
        markOf={(each) => <Avatar size="small" name={each.name} aria-hidden="true" />}
      />
    </Columns>
  );
}

type CheckProps<R> = {
  heading: string;
  hint: string;
  entity: AnyEntity;
  records: readonly R[];
  labelOf: (record: R) => string;
  /** What is before a record's link. */
  markOf?: (record: R) => ReactNode;
};

function Check<R extends BaseRecord>({ heading, hint, entity, records, labelOf, markOf }: CheckProps<R>) {
  const t = useText();

  return (
    <Column spanLarge={6}>
      <Card heading={heading} actions={<Badge tone={records.length > 0 ? 'info' : 'neutral'}>{records.length}</Badge>}>
        <Stack gap="small">
          <p className="board-manager-next__muted">{hint}</p>
          {records.length === 0 && <p className="board-manager-next__muted">{t('ownHomeAllGood')}</p>}
          {records.slice(0, ENTRY_LIMIT).map((record) => (
            <div key={record.id} className="board-manager-next__entry">
              {markOf?.(record)}
              <div className="board-manager-next__line">
                <RecordLink to={entity} id={record.id}>{labelOf(record)}</RecordLink>
              </div>
            </div>
          ))}
          {records.length > ENTRY_LIMIT && (
            <p className="board-manager-next__muted">{t('ownHomeMore', { count: records.length - ENTRY_LIMIT })}</p>
          )}
        </Stack>
      </Card>
    </Column>
  );
}
