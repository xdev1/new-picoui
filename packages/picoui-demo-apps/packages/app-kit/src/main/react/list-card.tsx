import type { DomainEntity, ViewRecordOf } from 'domain-spec/reading';
import type { ReactElement } from 'react';

import { Badge, Button, Card } from 'picoui/react';

import type { ListCardProps } from './api.js';
import { useList, useViewData, useViewTexts } from './data.js';

export { ListCard };

const DEFAULT_LIMIT = 5;

/**
 * An entity's first records in a card: what comes next, what waits, what needs a look. With their number in all; loaded
 * again after each change.
 *
 * ```tsx
 * <ListCard
 *   entity={meeting}
 *   heading={t('minutesToApprove')}
 *   where={{ 'status.minutes': 'draft' }}
 *   title={({ id, title }) => <PathLink to={`/meetings/${id}`}>{title}</PathLink>}
 * />
 * ```
 */
function ListCard<E extends DomainEntity>(props: ListCardProps<E>): ReactElement {
  const { entity, heading, help, empty, where, sort, include, limit = DEFAULT_LIMIT, start, title, subtitle, end } =
    props;
  const { cache } = useViewData();
  const texts = useViewTexts();

  const { records, total, isPending, error } = useList(entity, {
    ...(where && { where }),
    ...(sort && { sort }),
    ...(include && { include }),
    page: { offset: 0, limit },
  });

  const shown = records as unknown as readonly ViewRecordOf<E>[];
  const isFailed = error !== null && shown.length === 0;

  return (
    <Card
      heading={heading}
      actions={total > 0 && <Badge>{new Intl.NumberFormat(texts.locale).format(total)}</Badge>}
    >
      <div className="app-kit__card">
        {help !== undefined && <p className="app-kit__card-note">{help}</p>}
        {isFailed && (
          <div role="alert" className="app-kit__card-note">
            {texts.kit('loadFailed')}{' '}
            <Button type="button" variant="link" onClick={() => void cache.refresh()}>{texts.kit('tryAgain')}</Button>
          </div>
        )}
        {!isPending && !isFailed && total === 0 && (
          <p className="app-kit__card-note">{empty ?? texts.kit('noRecords')}</p>
        )}
        {shown.length > 0 && (
          <ul className="app-kit__card-list">
            {shown.map((record) => (
              <li key={record.id} className="app-kit__card-entry">
                {start?.(record)}
                <div className="app-kit__card-text">
                  <div className="app-kit__card-line">{title(record)}</div>
                  {subtitle && <div className="app-kit__card-line app-kit__card-note">{subtitle(record)}</div>}
                </div>
                {end?.(record)}
              </li>
            ))}
          </ul>
        )}
        {total > shown.length && shown.length > 0 && (
          <p className="app-kit__card-note">{texts.kit('andMore', { count: total - shown.length })}</p>
        )}
      </div>
    </Card>
  );
}
