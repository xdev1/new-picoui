import type { AnyEntity, FieldPath, FindQuery, RecordOf, SortDirection, WhereOf } from 'domain-spec';
import type { ReactElement, ReactNode } from 'react';
import { Fragment } from 'react';

import { Badge, Button, Card } from 'picoui/react';

import type { AnyRecord } from '../../shared/view-kit.js';
import { showField } from '../../shared/view-kit.js';
import type { ListSortOption } from '../../shared/views.js';
import { sortOf } from '../../shared/views.js';
import { recordTitle } from '../../texts/labels.js';
import { RecordLink } from '../app/navigation.js';
import { useBackend, useList } from '../data/queries.js';
import { useViewKit } from '../shared/use-view-kit.js';

export type { ListCardProps, RecordPart };
export { ListCard };

const DEFAULT_LIMIT = 5;

/**
 * What a place of an entry shows: fields, each by its type (a relation as links, a date in the language's format), or
 * what the app makes of the record. Several, also an array the app gives, have a dot between them; empty ones are left
 * out.
 */
type RecordPart<E extends AnyEntity> = readonly FieldPath<E['fields']>[] | ((record: RecordOf<E>) => ReactNode);

type ListCardProps<E extends AnyEntity> = {
  entity: E;
  /**
   * The key of the card's texts: its heading (`meetingUpcoming`), and where the app has them a line below it
   * (`meetingUpcomingHelp`) and what it says without records (`meetingUpcomingEmpty`). Without it, the heading is the
   * entity's name.
   */
  textKey?: string;
  /**
   * Which records. The same from render to render: a condition on the time is one from today, not from now, which
   * would load again with each render.
   */
  where?: WhereOf<E>;
  sort?: FieldPath<E['fields']> | { readonly [P in FieldPath<E['fields']>]?: SortDirection };
  /** The most records shown (5 by default); of the others only the number. */
  limit?: number;
  /** Before the title. */
  start?: RecordPart<E>;
  /** Below the title. */
  subtitle?: RecordPart<E>;
  /** At the entry's end. */
  end?: RecordPart<E>;
};

/**
 * The first records of an entity in a card, each its title as a link to its page: what comes next, what waits, what
 * needs a look. With their number in all; loaded again after each change.
 *
 * ```tsx
 * <ListCard entity={meeting} textKey="meetingToApprove" where={{ minutes: 'draft' }} subtitle={['board', 'start']} />
 * ```
 */
function ListCard<E extends AnyEntity>(props: ListCardProps<E>): ReactElement {
  const { entity, textKey, where, sort, limit = DEFAULT_LIMIT, start, subtitle, end } = props;
  const { texts } = useViewKit();
  const { cache } = useBackend();
  const sorted = sortOf(sort as ListSortOption | undefined);

  // Untyped here: the paths are the entity's.
  const query = {
    ...(where === undefined ? {} : { where }),
    ...(sorted === undefined ? {} : { sort: [sorted] }),
    page: { offset: 0, limit },
  } as unknown as FindQuery<E>;

  const { records, total, isPending, error } = useList(entity, query);
  const help = textKey === undefined ? null : texts.app(`${textKey}Help`);
  const isFailed = error !== null && records.length === 0;

  return (
    <Card
      heading={textKey === undefined ? texts.entity(entity, true) : texts.label(textKey)}
      actions={total > 0 && <Badge>{new Intl.NumberFormat(texts.locale).format(total)}</Badge>}
    >
      <div className="app-kit__card">
        {help !== null && <p className="app-kit__card-note">{help}</p>}
        {isFailed && (
          <div role="alert" className="app-kit__card-note">
            {texts.kit('loadFailed')}{' '}
            <Button type="button" variant="link" onClick={() => void cache.refresh([entity])}>
              {texts.kit('tryAgain')}
            </Button>
          </div>
        )}
        {!isPending && !isFailed && total === 0 && (
          <p className="app-kit__card-note">
            {(textKey === undefined ? null : texts.app(`${textKey}Empty`)) ?? texts.kit('noRecords')}
          </p>
        )}
        {records.length > 0 && (
          <ul className="app-kit__card-list">
            {records.map((record) => (
              <li key={record.id} className="app-kit__card-entry">
                <Part entity={entity} record={record} part={start} />
                <div className="app-kit__card-text">
                  <div className="app-kit__card-line">
                    <RecordLink to={entity} id={record.id}>{recordTitle(entity, record)}</RecordLink>
                  </div>
                  <Part
                    entity={entity}
                    record={record}
                    part={subtitle}
                    className="app-kit__card-line app-kit__card-note"
                  />
                </div>
                <Part entity={entity} record={record} part={end} />
              </li>
            ))}
          </ul>
        )}
        {total > records.length && records.length > 0 && (
          <p className="app-kit__card-note">{texts.kit('andMore', { count: total - records.length })}</p>
        )}
      </div>
    </Card>
  );
}

type PartProps<E extends AnyEntity> = {
  entity: E;
  record: RecordOf<E>;
  part: RecordPart<E> | undefined;
  className?: string;
};

function Part<E extends AnyEntity>({ entity, record, part, className }: PartProps<E>) {
  const kit = useViewKit();

  const contents = typeof part === 'function'
    ? [part(record)].flat()
    : (part ?? []).map((path) => showField(kit, entity, path, record as unknown as AnyRecord));

  const shown = contents.filter((each) => each !== undefined && each !== null && each !== '' && each !== false);

  return shown.length === 0 ? null : (
    <div className={className}>
      {shown.map((each, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a part has no other key than its place.
        <Fragment key={index}>
          {index > 0 && ' · '}
          {each}
        </Fragment>
      ))}
    </div>
  );
}
