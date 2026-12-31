import type { WriteResult } from 'domain-spec';
import { and } from 'domain-spec';
import type { DomainEntity, FieldData, Sort } from 'domain-spec/reading';
import { isMany, orderOf } from 'domain-spec/reading';
import type { ReactElement, ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { BuiltInFilter, IconContent, RowGroup, RowMove, RowQuery, TableAction } from 'picoui';
import {
  autocompleteFilter,
  booleanFilter,
  dateRangeFilter,
  generalAction,
  multiRowAction,
  numberRangeFilter,
  selectFilter,
  singleRowAction,
  textFilter,
} from 'picoui';
import { DataTable, useDataTableController, useDialogs, useToasts } from 'picoui/react';

import { keyText } from '../data/data-cache.js';
import { iconImages } from '../shared/icon-images.js';
import type { ColumnSpec, Needs, RecordRow, TableColumnView } from '../table/columns.js';
import { columnsOf, needsOf, valuesAt } from '../table/columns.js';
import { filterKindOf, whereOf } from '../table/filters.js';
import type { OrderedPart } from '../table/ordered.js';
import { GROUP_KEY, moveOf, NUMBER_KEY, orderedParts, rowsOf } from '../table/ordered.js';
import { until } from '../table/until.js';
import type { ViewTexts } from '../texts/texts.js';
import { labelOf, valueContent, valueText } from '../value/value-text.js';
import type { EntityTableProps, TableButton } from './api.js';
import type { AnyData } from './data.js';
import { useQuery, useViewData, useViewTexts } from './data.js';
import { showValue } from './value-view.js';

export { EntityTable };

/**
 * An entity's records as picoui's data table, its columns named by the fields' paths: sorted, filtered and searched by
 * the server, loaded again after a change. It opens, edits and creates nothing itself (`onOpen`, `onEdit`, `onNew`); with
 * `removable` it deletes the selected ones.
 *
 * ```tsx
 * <EntityTable
 *   entity={meeting}
 *   columns={{ start: t('start'), title: t('title'), 'board.name': t('board') }}
 *   onOpen={(each) => navigate(`/meetings/${each.id}`)}
 * />
 * ```
 */
function EntityTable<E extends DomainEntity>(props: EntityTableProps<E>): ReactElement | null {
  const { entity, where = {}, group } = props as unknown as AnyTableProps;
  const isOrdered = entity.order !== undefined && entity.order in where;

  if (group !== undefined && !isOrdered) {
    throw new Error(
      `app-kit: groups need all records of one parent: \`where\` names its "${entity.order ?? 'order'}".`,
    );
  }

  // Untyped from here on: the paths and the records are the entity's. Another entity is another table.
  return isOrdered
    ? <OrderedTable key={entity.name} {...props as unknown as AnyTableProps} />
    : <PagedTable key={entity.name} {...props as unknown as AnyTableProps} />;
}

type Values = Readonly<Record<string, unknown>>;

type SortValue = Sort<string>;

type AnyTableProps =
  & Pick<
    EntityTableProps<DomainEntity>,
    'title' | 'subtitle' | 'numbered' | 'onNew' | 'savedFilters' | 'actions'
  >
  & {
    entity: DomainEntity;
    columns: Readonly<Record<string, string | TableColumnView>>;
    include?: Needs;
    sort?: SortValue;
    where?: Values;
    group?: { readonly by: string; readonly show: string; readonly sum?: string };
    removable?: boolean | { readonly question: (records: readonly RecordRow[]) => string };
    detail?: (record: RecordRow) => ReactNode;
    onOpen?: (record: RecordRow) => void;
    onEdit?: (record: RecordRow) => void;
    rowActions?: readonly TableButton<[record: RecordRow]>[];
  };

const settings = { density: 'compact', footer: 'auto', showTotal: true, reloadable: true } as const;

const pageSizes = [10, 25, 50] as const;

// A list whose rows are dragged is one page: all of it is there to drop on.
const wholeList = [1000] as const;

/** What both tables have: the columns, what they need, whether there is a search, and the records' actions. */
function useTableParts(props: AnyTableProps, canCreate: boolean, isOrdered: boolean) {
  const { entity, columns, include, detail, title, subtitle } = props;
  const { any: data } = useViewData();
  const texts = useViewTexts();
  const actions = useTableActions(props, texts, canCreate);
  const specs = columnsOf(data.domain, entity, columns);

  const latest = useRef(detail);

  latest.current = detail;

  // `null`: the row does not expand.
  const renderDetail = useMemo(() => (row: RecordRow) => {
    const content = latest.current?.(row);

    return content === undefined || content === false || content === '' ? null : content;
  }, []);

  return {
    texts,
    specs,
    needs: needsOf(specs, include),
    parts: {
      columns: specs.map((spec) => columnOf(spec, texts, isOrdered)),
      actions,
      ...(title === undefined ? {} : { title }),
      ...(subtitle === undefined ? {} : { subtitle }),
      ...(detail === undefined ? {} : { renderDetail }),
    },
    searchable: (data.domain.search[entity.name]?.length ?? 0) > 0,
  };
}

function PagedTable(props: AnyTableProps): ReactElement {
  const { entity, where = {}, sort, savedFilters } = props;
  const { any: data, cache } = useViewData();
  const [canCreate, setCanCreate] = useState(false);
  const { texts, specs, needs, parts, searchable } = useTableParts(props, canCreate, false);
  const [defaultSort] = useState(() => firstOf(sort));

  const load = async ({ filters, search, sort: chosen, page, pageSize }: RowQuery, signal: AbortSignal) => {
    const isDefault = chosen?.key === defaultSort?.key && chosen?.direction === defaultSort?.direction;
    const order = isDefault ? sort : chosen && [{ by: chosen.key, direction: chosen.direction }];
    const query = {
      // The table's own conditions may be combined ones.
      where: and(whereOf(specs, filters), where),
      ...(search.trim() === '' ? {} : { search }),
      ...(order === undefined ? {} : { sort: order }),
      page: { offset: (page - 1) * pageSize, limit: pageSize },
      include: needs,
    };
    const { records, total, can } = await until(
      signal,
      cache.load(['find', entity.name, query], (own) => data.find(entity, query, own)),
    );

    setCanCreate(can.create);

    return { rows: records as unknown as readonly RecordRow[], total };
  };

  const latest = useRef(load);

  latest.current = load;

  const source = useMemo(() => ({
    load: (query: RowQuery, signal: AbortSignal) => latest.current(query, signal),
    onChange: cache.onStale,
  }), [cache]);

  const filters = useFilters(specs, entity, where, texts);

  const controller = useDataTableController<RecordRow>({
    ...parts,
    source,
    filters,
    ...(defaultSort === undefined ? {} : { defaultSort }),
  });

  // Other conditions, or other fields that a column shows: other rows.
  useReload(controller, keyText([where, needs]));

  return (
    <div className="app-kit__table">
      <DataTable
        controller={controller}
        {...settings}
        searchable={searchable}
        pageSize={50}
        pageSizeOptions={pageSizes}
        {...(savedFilters === undefined ? {} : { savedFilters })}
      />
    </div>
  );
}

function useReload(controller: { reload(): void }, text: string): void {
  const shown = useRef(text);

  useEffect(() => {
    if (shown.current !== text) {
      shown.current = text;
      controller.reload();
    }
  }, [controller, text]);
}

const firstOf = (sort: SortValue | undefined) => {
  const [first] = orderOf(sort);

  return first && { key: first[0], direction: first[1] };
};

// The records of one parent in their order, all of them, dragged to their places, in the groups of `group` too.
function OrderedTable(props: AnyTableProps): ReactElement | null {
  const { entity, where = {}, group, numbered = false } = props;
  const { data: { domain } } = useViewData();
  const groupEntity = group === undefined ? undefined : domain.model.entities[
    (entity.fields as Readonly<Record<string, { readonly target?: string }>>)[group.by]?.target ?? ''
  ] as DomainEntity | undefined;

  if (group !== undefined && groupEntity?.order === undefined) {
    throw new Error(`app-kit: the records of "${group.by}" have no order of their own, so they are no groups.`);
  }

  // `include` for the table's own functions comes from its columns, so the records are asked for once, here.
  const needs = needsOf(columnsOf(domain, entity, props.columns), props.include);
  const query = { where, include: needs };
  const items = useQuery(['find', entity.name, query], (data, signal) => data.find(entity, query, signal));

  const groupQuery = { where: { [groupEntity?.order ?? '']: where[entity.order ?? ''] } };
  const groups = useQuery(
    groupEntity === undefined ? undefined : ['find', groupEntity.name, groupQuery],
    (data, signal) => data.find(groupEntity ?? entity, groupQuery, signal),
  );
  const texts = useViewTexts();

  // Other columns ask for more of the records: those shown stay meanwhile.
  const last = useRef<Loaded>(undefined);
  const isLoaded = items.data !== undefined && (group === undefined || groups.data !== undefined);

  if (isLoaded) {
    last.current = {
      records: items.data?.records as unknown as readonly RecordRow[],
      groups: (groups.data?.records ?? []) as unknown as readonly RecordRow[],
      canCreate: items.data?.can.create ?? false,
    };
  }

  const loaded = last.current;
  const failed = items.error ?? (group === undefined ? null : groups.error);

  if (loaded === undefined && failed === null) {
    return null;
  }

  const shown = orderedParts(
    loaded?.records ?? [],
    (loaded?.groups ?? []).map((each) => ({ id: each.id, title: String(each[group?.show ?? ''] ?? '') })),
    group?.by,
    numbered,
    texts.kit('otherGroup'),
  );
  const isGrouped = shown.some(({ key }) => key !== '');

  // A row that may not be changed is refused at its new place; without any that may, there are no handles.
  const canMove = loaded?.records.some(({ can }) => can.update) ?? false;
  // Likewise no boxes to select rows by, without any that may be deleted.
  const canRemove = loaded?.records.some(({ can }) => can.remove) ?? false;
  const removable = canRemove && (props.removable ?? false);

  // With the first group, and without the last one, it is another table; so it is once its rows can be moved or deleted.
  return (
    <OrderedRows
      key={`${isGrouped ? 'grouped' : 'flat'} ${canMove ? 'moved' : 'fixed'} ${canRemove ? 'removable' : 'kept'}`}
      {...props}
      removable={removable}
      shown={shown}
      isGrouped={isGrouped}
      canMove={canMove}
      canCreate={loaded?.canCreate ?? false}
      failed={loaded === undefined ? failed : null}
    />
  );
}

type Loaded = {
  readonly records: readonly RecordRow[];
  readonly groups: readonly RecordRow[];
  readonly canCreate: boolean;
};

type OrderedRowsProps = AnyTableProps & {
  shown: readonly OrderedPart[];
  isGrouped: boolean;
  canMove: boolean;
  canCreate: boolean;
  /** Nothing is there, as it could not be loaded. */
  failed: unknown;
};

function OrderedRows(props: OrderedRowsProps): ReactElement {
  const { entity, where = {}, group, numbered = false, shown, isGrouped, canMove, canCreate, failed } = props;
  const { any: data, cache } = useViewData();
  const { texts, parts, searchable } = useTableParts(props, canCreate, true);
  const attempt = useAttempt(texts);

  const load = async ({ search }: RowQuery, signal: AbortSignal) => {
    if (failed !== null) {
      // "Try again" of the table.
      void cache.refresh();
      throw failed;
    }

    const query = { where, search };
    const found = search.trim() === '' ? undefined : await until(
      signal,
      cache.load(['find', entity.name, query], (own) => data.find(entity, query, own)),
    );

    return rowsOf(shown, found && new Set((found.records as unknown as readonly RecordRow[]).map(({ id }) => id)));
  };

  const reorder = async (move: RowMove<RecordRow>) => {
    const { place, changes } = moveOf(move, isGrouped ? group?.by : undefined);
    const id = move.row.id as never;

    if (place !== undefined) {
      await attempt(() => data.move(entity, id, { ...place, ...(changes === undefined ? {} : { changes }) } as never));
    } else if (changes !== undefined) {
      // Into an empty group.
      await attempt(() => data.update(entity, id, changes as never));
    }
  };

  const latest = useRef({ load, reorder });

  latest.current = { load, reorder };

  const source = useMemo(
    () => ({ load: (query: RowQuery, signal: AbortSignal) => latest.current.load(query, signal) }),
    [],
  );
  const reorderRow = useMemo(() => (move: RowMove<RecordRow>) => latest.current.reorder(move), []);

  const renderGroup = ({ key }: RowGroup<RecordRow>): ReactNode => {
    const { title = '', rows = [] } = shown.find((part) => part.key === key) ?? {};
    const field = group?.sum === undefined ? undefined : entity.fields[group.sum];

    if (field === undefined || group?.sum === undefined) {
      return title;
    }

    const { sum } = group;
    const total = rows.reduce((all, row) => all + Number(row[sum] ?? 0), 0);

    return showValue([{ text: `${title} ` }, { text: valueText(field, total, texts), muted: true }]);
  };

  const controller = useDataTableController<RecordRow>({
    ...parts,
    columns: [...(numbered ? [numberColumn] : []), ...parts.columns],
    source,
    ...(canMove ? { reorder: reorderRow } : {}),
    ...(isGrouped ? { groupBy: GROUP_KEY, renderGroup } : {}),
  });

  const rows = useRef(shown);

  useEffect(() => {
    // Not with each render: with other records.
    if (keyText([rows.current]) !== keyText([shown])) {
      rows.current = shown;
      controller.reload();
    }
  }, [controller, shown]);

  return (
    <div className="app-kit__table">
      <DataTable
        controller={controller}
        {...settings}
        layout="table"
        searchable={searchable}
        pageSize={wholeList[0]}
        pageSizeOptions={wholeList}
      />
    </div>
  );
}

const numberColumn = {
  key: NUMBER_KEY,
  header: '#',
  sortable: false,
  hideable: false,
  width: 0.5,
  align: 'end',
  render: (row: RecordRow) => String(row[NUMBER_KEY]),
} as const;

const narrowKinds = new Set(['number', 'boolean']);

// The values a filter offers: a choice's, or a state's names.
const optionsOf = (field: FieldData): readonly string[] =>
  field.kind === 'choice' ? field.values : field.kind === 'oneOf' ? Object.keys(field.states) : [];

// A column's share of the table's width, by what its values need.
const widthOf = ({ field, relation }: ColumnSpec) =>
  narrowKinds.has(field.kind)
    ? 0.8
    : relation === undefined && (isMany(field) || field.kind === 'text' || field.kind === 'longText')
    ? 2
    : 1.3;

const columnOf = (spec: ColumnSpec, texts: ViewTexts, isOrdered: boolean) => ({
  key: spec.path,
  header: spec.label,
  sortable: !isOrdered && spec.isQueryable,
  hideable: true,
  hidden: spec.hidden === true,
  width: widthOf(spec),
  align: spec.field.kind === 'number' ? 'end' as const : 'start' as const,
  render: (row: RecordRow): ReactNode =>
    spec.render === undefined ? cellOf(spec, row, texts) : spec.render(row as never) as ReactNode,
});

function cellOf(spec: ColumnSpec, row: RecordRow, texts: ViewTexts): ReactNode {
  const { field } = spec;
  const values = valuesAt(spec, row);

  return values.length > 1
    ? values.map((value) => valueText(field, value, texts, spec)).join(', ')
    : showValue(valueContent(field, values[0], texts, spec));
}

// So many values are a list to choose from, more are found by typing.
const LONG_CHOICE = 15;

type Filters = Readonly<Record<string, BuiltInFilter>>;

// The filters of the columns, the same objects while nothing they are made of changed: what the user has open stays.
function useFilters(
  specs: readonly ColumnSpec[],
  entity: DomainEntity,
  where: Values,
  texts: ViewTexts,
): Filters {
  const { any: data } = useViewData();
  const fixed = Object.keys(where);
  const shown = specs.filter(({ path, relation }) =>
    !fixed.some((each) => each === path || (relation !== undefined && each.split('.')[0] === relation))
  );
  const options = shown.map((spec) => ({
    spec,
    options: optionsOf(spec.field)
      .map((value) => ({ value, label: labelOf(spec.labels, value) })),
  }));
  const text = JSON.stringify(options.map(({ spec: { path }, options }) => [path, options]));

  // biome-ignore lint/correctness/useExhaustiveDependencies: the text stands for the columns.
  return useMemo(() =>
    Object.fromEntries(options.flatMap(({ spec, options }) => {
      const filter = filterOf(spec, options, entity, data, texts);

      return filter === undefined ? [] : [[spec.path, filter]];
    })), [text, entity, data, texts]);
}

function filterOf(
  spec: ColumnSpec,
  options: readonly { readonly value: string; readonly label: string }[],
  entity: DomainEntity,
  data: AnyData,
  texts: ViewTexts,
): BuiltInFilter | undefined {
  switch (filterKindOf(spec)) {
    case 'text':
      return textFilter();

    case 'number':
      return numberRangeFilter();

    case 'date':
      return dateRangeFilter();

    case 'boolean':
      return booleanFilter();

    case 'choice':
      return options.length <= LONG_CHOICE
        ? selectFilter({ options, multiple: true })
        : autocompleteFilter({
          multiple: true,
          minQueryLength: 0,
          load: async (search) => {
            const lower = search.trim().toLowerCase();

            return options.filter(({ label }) => label.toLowerCase().includes(lower));
          },
          optionsOf: async (values) => options.filter(({ value }) => values.includes(value)),
        });

    case 'related': {
      const { relation = '', name, field } = spec;
      const target = data.domain.model.entities[
        (entity.fields as Readonly<Record<string, { readonly target?: string }>>)[relation]?.target ?? ''
      ] as DomainEntity;

      const find = async (query: object, signal?: AbortSignal) => {
        const { records } = await data.find(target, query, signal);

        return (records as unknown as readonly RecordRow[])
          .map((record) => ({ value: record.id, label: valueText(field, record[name], texts) }));
      };

      return autocompleteFilter({
        multiple: true,
        minQueryLength: 0,
        load: (search, signal) => {
          const where = search.trim() === '' ? {} : { [name]: { contains: search.trim() } };

          return find({ where, sort: name, page: { offset: 0, limit: 20 } }, signal);
        },
        // A saved filter's records, by their ids.
        optionsOf: (ids) => find({ where: { id: { in: ids } } }),
      });
    }

    default:
      return undefined;
  }
}

/** Runs a change; why it was refused is a toast. */
function useAttempt(texts: ViewTexts): (change: () => Promise<WriteResult<unknown>>) => Promise<boolean> {
  const toasts = useToasts();

  return async (change) => {
    try {
      const result = await change();

      if (!result.ok) {
        toasts.error(texts.error(result.error));
      }

      return result.ok;
    } catch (error) {
      console.error(error);
      toasts.error(texts.kit('failed'));

      return false;
    }
  };
}

const iconOf = (icon: IconContent | undefined) => (icon === undefined ? {} : { icon });

function useTableActions(
  props: AnyTableProps,
  texts: ViewTexts,
  canCreate: boolean,
): readonly TableAction<RecordRow>[] {
  const { entity, onNew, onOpen, onEdit, removable, actions = [], rowActions = [] } = props;
  const { any: data } = useViewData();
  const dialogs = useDialogs();
  const toasts = useToasts();
  const attempt = useAttempt(texts);
  const isLink = entity.link !== undefined;

  const remove = async (chosen: readonly RecordRow[]) => {
    // Of several chosen ones, those that may go.
    const going = chosen.filter(({ can }) => can.remove);
    const count = going.length;

    if (count === 0) {
      toasts.error(texts.kit('forbidden'));

      return;
    }

    const { canceled } = await dialogs.confirm({
      title: typeof removable === 'object'
        ? removable.question(going)
        : texts.kit(isLink ? 'removeManyQuestion' : 'deleteManyQuestion', { count }),
      content: texts.kit(isLink ? 'removeLink' : 'deleteNote'),
      buttons: { confirm: texts.kit(isLink ? 'remove' : 'delete'), cancel: texts.kit('cancel') },
      critical: true,
    });

    if (!canceled && await attempt(() => data.remove(entity, going.map(({ id }) => id) as never))) {
      toasts.success(texts.kit(isLink ? 'removed' : 'deleted', { count }));
    }
  };

  return [
    ...(onNew === undefined || !canCreate ? [] : [
      generalAction('new', () => onNew(), {
        label: texts.kit(isLink ? 'add' : 'new'),
        icon: iconImages.add,
        variant: 'primary',
      }),
    ]),
    ...actions.map(({ label, icon, onClick }, index) =>
      generalAction(`action-${index}`, () => onClick(), { label, ...iconOf(icon) })
    ),
    ...(onOpen === undefined ? [] : [
      singleRowAction('open', (row: RecordRow) => onOpen(row), {
        icon: iconImages.open,
        tip: texts.kit('open'),
        show: 'column',
        default: true,
      }),
    ]),
    ...rowActions.map(({ label, icon, onClick }, index) =>
      singleRowAction(`row-action-${index}`, (row: RecordRow) => onClick(row), {
        ...(icon === undefined ? { label } : { icon, tip: label }),
        show: 'both',
        default: onOpen === undefined && index === 0,
      })
    ),
    ...(onEdit === undefined ? [] : [
      singleRowAction('edit', (row: RecordRow) => onEdit(row), {
        icon: iconImages.edit,
        tip: texts.kit('edit'),
        show: 'both',
        default: onOpen === undefined && rowActions.length === 0,
        visible: ({ can }) => can.update,
      }),
    ]),
    ...(removable !== undefined && removable !== false
      ? [
        multiRowAction('delete', (rows: readonly RecordRow[]) => remove(rows), {
          label: texts.kit(isLink ? 'remove' : 'delete'),
          icon: iconImages.remove,
          danger: true,
        }),
      ]
      : []),
  ];
}
