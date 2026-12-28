import type { ComponentType, ReactElement, ReactNode } from 'react';
import { Fragment } from 'react';

import {
  Button,
  DescriptionList,
  DescriptionListItem,
  PageHeader,
  Stack,
  StatusView,
  Tab,
  TabPanel,
  Tabs,
} from 'picoui/react';

import type { AnyEntity, BaseRecord } from '../../api/index.js';
import type { Relation } from '../../shared/model.js';
import { fieldPaths, relationsTo } from '../../shared/model.js';
import { isComponent, textKey } from '../../shared/utils.js';
import { isEmpty, readPath } from '../../shared/values.js';
import type { KitTexts } from '../../texts/texts.js';
import type { AppIcon, EntityModuleSpec, FieldViewSpec, ListSpec, ListTabSpec, RelatedTabSpec } from '../api/index.js';
import { useNavigateTo } from '../app/navigation.js';
import { useRecord } from '../data/queries.js';
import type { EntityListProps } from '../list/entity-list.js';
import { EntityList } from '../list/entity-list.js';
import { AppIconView } from '../shared/app-icon.js';
import { useKit } from '../shared/context.js';
import { PencilIcon, TrashIcon } from '../shared/icons.js';
import { listOfEntity, moduleOf, OVERVIEW, pathOfView } from '../shared/views.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { actionLabel, recordTitle, useRecordFlows } from './flows.js';
import { FieldContent, ValueView } from './value-view.js';

export { RecordPage };

type AnyRecord = BaseRecord & Readonly<Record<string, unknown>>;

type RecordComponent = ComponentType<{ readonly record: AnyRecord }>;

type RecordPageProps = {
  module: EntityModuleSpec;
  id: string;
  /** The shown tab's key; none, or one the page does not have: the overview. */
  tab: string | undefined;
  /** The user chose another tab; `undefined`: the overview. */
  onTab: (tab: string | undefined) => void;
};

/** A tab of the page: its key, its label with its icon, and what it shows. */
type PageTab = {
  key: string;
  label: string;
  icon: AppIcon | undefined;
  render: (record: AnyRecord) => ReactNode;
};

/**
 * A record's page: its header (the title, its choices with tones as badges, "Edit", "Delete" and the actions; the
 * module's `subtitle` below), then tabs: "Overview" (its fields) and the module's; without any, one per entity whose
 * records point to it (their list; "New" there sets this record) and per link (the other records). A page of the app's
 * own gets the loaded record instead.
 */
function RecordPage({ module, id, tab, onTab }: RecordPageProps): ReactElement | null {
  const { entity } = module;
  const texts = useKitTexts();
  const { app } = useKit();
  const flows = useRecordFlows();
  const navigateTo = useNavigateTo();
  const { record, isPending } = useRecord(entity, id);

  if (isPending) {
    return null;
  }

  if (record === undefined) {
    return (
      <StatusView
        kind="not-found"
        heading={texts.kit('notFoundTitle')}
        message={texts.kit('notFoundMessage')}
      />
    );
  }

  const current = record as unknown as AnyRecord;
  const Page = module.page.component as RecordComponent | undefined;

  if (Page !== undefined) {
    return <Page record={current} />;
  }

  const tabs = app === undefined ? [] : tabsOf(module, texts, app);
  const shown = tabs.find((each) => each.key === tab);
  const fields = module.page.fields ?? fieldPaths(entity).filter((path) => path !== entity.title);
  const badges = Object.entries(entity.fields).filter(([, field]) =>
    field.kind === 'choice' && field.tones !== undefined
  );

  const remove = async () => {
    if (await flows.remove(entity, [current])) {
      navigateTo(entity);
    }
  };

  const actions = (
    <>
      <Button
        type="button"
        size="small"
        disabled={current.can['edit'] === false}
        onClick={() => flows.edit(entity, current)}
      >
        <PencilIcon />
        {texts.kit('edit')}
      </Button>
      <Button type="button" size="small" disabled={current.can['remove'] === false} onClick={() => void remove()}>
        <TrashIcon />
        {texts.kit('delete')}
      </Button>
      {module.page.actions.map((action) => {
        const allowed = current.can[action.name] !== false && (action.when?.(current as never) ?? true);

        return (
          <Button
            key={action.name}
            type="button"
            size="small"
            disabled={!allowed}
            onClick={() => flows.run(action, [current])}
          >
            {actionLabel(texts, action)}
          </Button>
        );
      })}
    </>
  );

  return (
    <Stack>
      <PageHeader
        heading={recordTitle(entity, current)}
        badges={badges.map(([path]) => (
          <ValueView key={path} entity={entity} path={path} record={current} texts={texts} />
        ))}
        actions={actions}
      />
      <Subtitle entity={entity} record={current} fields={module.page.subtitle} texts={texts} />
      <Tabs
        className="app-kit__record-tabs"
        value={shown?.key ?? OVERVIEW}
        onChange={(key) =>
          onTab(key === OVERVIEW ? undefined : key)}
      >
        <Tab value={OVERVIEW}>{texts.kit('overview')}</Tab>
        {tabs.map((each) => (
          <Tab key={each.key} value={each.key}>
            {each.icon !== undefined && <AppIconView icon={each.icon} />}
            {each.label}
          </Tab>
        ))}
        <TabPanel value={shown?.key ?? OVERVIEW} className="app-kit__record-panel">
          {shown === undefined
            ? <Overview entity={entity} record={current} fields={fields} texts={texts} />
            : shown.render(current)}
        </TabPanel>
      </Tabs>
    </Stack>
  );
}

type SubtitleProps = { entity: AnyEntity; record: AnyRecord; fields: readonly FieldViewSpec[]; texts: KitTexts };

// The line below the title: the fields that have a value (a relation as a link), a dot between two.
function Subtitle({ entity, record, fields, texts }: SubtitleProps) {
  const shown = fields.filter((view) => !isEmpty(readPath(record, pathOfView(view))));

  return shown.length === 0 ? null : (
    <p className="app-kit__record-subtitle">
      {shown.map((view, index) => (
        <Fragment key={pathOfView(view)}>
          {index > 0 && ' · '}
          <FieldContent entity={entity} view={view} record={record} texts={texts} />
        </Fragment>
      ))}
    </p>
  );
}

type OverviewProps = {
  entity: AnyEntity;
  record: AnyRecord;
  fields: NonNullable<EntityModuleSpec['page']['fields']>;
  texts: KitTexts;
};

// The record's fields as labels and values, an empty one as "–"; or the app's own overview.
function Overview({ entity, record, fields, texts }: OverviewProps) {
  if (isComponent(fields)) {
    const Content = fields as RecordComponent;

    return <Content record={record} />;
  }

  return (
    <DescriptionList className="app-kit__record-fields">
      {fields.map((view) => (
        <DescriptionListItem key={pathOfView(view)} label={texts.label(entity.name, pathOfView(view))}>
          {typeof view === 'string' && isEmpty(readPath(record, view))
            ? '–'
            : <FieldContent entity={entity} view={view} record={record} texts={texts} />}
        </DescriptionListItem>
      ))}
    </DescriptionList>
  );
}

type App = NonNullable<ReturnType<typeof useKit>['app']>;

// The page's tabs: the module's in their order, else one per relation that points to the entity.
function tabsOf(module: EntityModuleSpec, texts: KitTexts, app: App): PageTab[] {
  const { entity, page } = module;

  if (page.tabs === undefined) {
    const keys = new Set<string>([OVERVIEW]);

    return relationsTo(app.domain, entity).map((relation) => {
      const tab = relationTab(app, texts, relation);
      // A key that is taken (two relations of one entity): with the relation's field.
      const key = keys.has(tab.key) ? `${tab.key}-${relation.field}` : tab.key;

      keys.add(key);

      return { ...tab, key };
    });
  }

  return Object.entries(page.tabs).map(([key, tab]) => {
    const label = texts.app(textKey(entity.name, key));
    const subtitleOf = (record: AnyRecord) =>
      texts.app(textKey(entity.name, key, 'subtitle'), { title: recordTitle(entity, record) }) ?? undefined;

    if (isListTab(tab)) {
      const list = { ...listOfEntity(app, tab.entity), ...tab.list };

      return {
        key,
        label: label ?? texts.entity(tab.entity, true),
        icon: moduleOf(app, tab.entity)?.[1].icon,
        render: (record) => (
          <EntityList
            key={record.id}
            entity={tab.entity}
            columns={list.columns}
            hidden={list.hidden}
            where={tab.where(record)}
            title={label ?? texts.entity(tab.entity, true)}
            subtitle={subtitleOf(record)}
            sort={list.sort}
          />
        ),
      };
    }

    if (isRelatedTab(tab)) {
      const relation = relationsTo(app.domain, entity).find((each) => each.entity === tab.entity);

      if (relation !== undefined) {
        return { ...relationTab(app, texts, relation, { tab, label, subtitleOf }), key };
      }
    }

    const Component = tab as RecordComponent;

    return {
      key,
      label: texts.label(entity.name, key),
      icon: undefined,
      render: (record) => <Component record={record} />,
    };
  });
}

const isListTab = (tab: object): tab is ListTabSpec => 'kind' in tab && tab.kind === 'list';

const isRelatedTab = (tab: object): tab is RelatedTabSpec => 'kind' in tab && tab.kind === 'related';

type RelationView = {
  tab: RelatedTabSpec;
  label: string | null;
  subtitleOf: (record: AnyRecord) => string | undefined;
};

// The records that point to this one by a relation field ("New" sets it), or a link's other records.
function relationTab(app: App, texts: KitTexts, { entity, field }: Relation, view?: RelationView): PageTab {
  const sides: readonly string[] = entity.link ?? [];
  const side = sides.find((each) => each !== field);
  // What the tab shows and opens: a link's other side, else the entity itself.
  const target = side === undefined ? entity : (entity.fields[side]?.target?.() ?? entity);
  const listed = listOfEntity(app, entity);
  const label = view?.label ?? texts.entity(target, true);
  const sort = view?.tab.list.sort ?? relationSort(entity, listed.sort);

  const columns = (view?.tab.list.columns
    ?? (side === undefined
      ? listed.columns
      : [side, ...Object.keys(entity.fields).filter((key) => !sides.includes(key))]))
    .filter((each) => pathOfView(each) !== field);

  return {
    key: moduleOf(app, target)?.[0] ?? target.name,
    label,
    icon: moduleOf(app, target)?.[1].icon,
    render: (record) => (
      <RelationList
        key={record.id}
        entity={entity}
        columns={columns}
        hidden={view?.tab.list.hidden ?? listed.hidden}
        where={{ [field]: record.id }}
        fixed={{ [field]: record.id }}
        title={label}
        subtitle={view?.subtitleOf(record)}
        sort={sort}
        {...(side === undefined ? {} : { link: { side, target } })}
      />
    ),
  };
}

// A list's sort in a tab: the entity's own, its module's; none for one with an order of its own.
function relationSort(entity: AnyEntity, listed: ListSpec['sort']) {
  if (entity.order !== undefined) {
    return undefined;
  }

  const field = entity.sort ?? (entity.file ? 'uploadedAt' : undefined);

  return field === undefined ? listed : { field, direction: 'asc' as const };
}

type RelationListProps = EntityListProps & { link?: { side: string; target: AnyEntity } };

// A link's row opens the other record.
function RelationList({ link, ...list }: RelationListProps) {
  const navigateTo = useNavigateTo();

  return (
    <EntityList
      {...list}
      {...(link === undefined ? {} : { open: (row: AnyRecord) => navigateTo(link.target, String(row[link.side])) })}
    />
  );
}
