import type { ComponentType, ReactElement, ReactNode } from 'react';
import { Fragment, useState } from 'react';

import { Button, PageHeader, StatusView, Tab, TabPanel, Tabs } from 'picoui/react';

import type { AnyEntity, BaseRecord, EntityModuleSpec, ListTabSpec } from '../api/index.js';
import { moduleOf, useNavigateTo } from '../app/navigation.js';
import { useRecord } from '../data/queries.js';
import { EntityList } from '../list/entity-list.js';
import { useKit } from '../shared/context.js';
import { PencilIcon, TrashIcon } from '../shared/icons.js';
import { fieldPaths, isLink, relationsTo } from '../shared/model.js';
import { isEmpty, readPath } from '../shared/values.js';
import type { KitTexts } from '../texts/texts.js';
import { useKitTexts } from '../texts/texts.js';
import { actionLabel, recordTitle, useRecordFlows } from './flows.js';
import { ValueView } from './value-view.js';

export { RecordPage };

type AnyRecord = BaseRecord & Readonly<Record<string, unknown>>;

const OVERVIEW = 'overview';

type RecordPageProps = {
  module: EntityModuleSpec;
  id: string;
};

/** A tab of the page: its key, its label, and what it shows. */
type PageTab = { key: string; label: string; render: (record: AnyRecord) => ReactNode };

/**
 * A record's page: its header (the title, its choices with tones as badges, "Edit", "Delete" and the actions), then
 * tabs: "Overview" (its fields), one per entity whose records point to it (their list; "New" there sets this record),
 * one per link (the other records), and the module's own.
 */
function RecordPage({ module, id }: RecordPageProps): ReactElement | null {
  const { entity } = module;
  const texts = useKitTexts();
  const { app } = useKit();
  const flows = useRecordFlows();
  const navigateTo = useNavigateTo();
  const { record, isPending } = useRecord(entity, id);
  const [tab, setTab] = useState(OVERVIEW);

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
  const tabs = app === undefined ? [] : tabsOf(module, texts, app);
  const shown = tabs.some((each) => each.key === tab) ? tab : OVERVIEW;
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
    <div className="app-kit__record-page">
      <PageHeader
        heading={recordTitle(entity, current)}
        badges={badges.map(([path]) => (
          <ValueView key={path} entity={entity} path={path} record={current} texts={texts} />
        ))}
        actions={actions}
      />
      <Tabs className="app-kit__record-tabs" value={shown} onChange={setTab}>
        <Tab value={OVERVIEW}>{texts.kit('overview')}</Tab>
        {tabs.map((each) => <Tab key={each.key} value={each.key}>{each.label}</Tab>)}
        <TabPanel value={shown} className="app-kit__record-panel">
          {shown === OVERVIEW
            ? <Overview entity={entity} record={current} fields={fields} texts={texts} />
            : tabs.find((each) =>
              each.key === shown
            )?.render(current)}
        </TabPanel>
      </Tabs>
    </div>
  );
}

type OverviewProps = { entity: AnyEntity; record: AnyRecord; fields: readonly string[]; texts: KitTexts };

// The record's fields as labels and values; an empty one as "–".
function Overview({ entity, record, fields, texts }: OverviewProps) {
  return (
    <dl className="app-kit__record-fields">
      {fields.map((path) => {
        const empty = isEmpty(readPath(record, path));

        return (
          <Fragment key={path}>
            <dt className="app-kit__record-label">{texts.label(entity.name, path)}</dt>
            <dd className="app-kit__record-value">
              {empty ? '–' : <ValueView entity={entity} path={path} record={record} texts={texts} />}
            </dd>
          </Fragment>
        );
      })}
    </dl>
  );
}

// The page's tabs: the relations' and the links', then the module's own.
function tabsOf(
  module: EntityModuleSpec,
  texts: KitTexts,
  app: NonNullable<ReturnType<typeof useKit>['app']>,
): PageTab[] {
  const { entity } = module;
  const tabs: PageTab[] = [];

  for (const relation of relationsTo(app, entity)) {
    const other = relation.entity;

    if (isLink(other)) {
      const sides = other.link ?? ['', ''];
      const side = sides[0] === relation.field ? sides[1] : sides[0];
      const target = other.fields[side]?.target?.();
      const columns = [side, ...Object.keys(other.fields).filter((key) => !sides.includes(key))];

      tabs.push({
        key: `${other.name}-${relation.field}`,
        label: target === undefined ? texts.entity(other, true) : texts.entity(target, true),
        render: (record) => (
          <LinkTab
            link={other}
            field={relation.field}
            side={side}
            target={target}
            columns={columns}
            record={record}
            texts={texts}
          />
        ),
      });
    } else {
      const listed = moduleOf(app, other)?.[1].list;
      const columns = (listed?.columns ?? fieldPaths(other)).filter((path) => path !== relation.field);

      tabs.push({
        key: `${other.name}-${relation.field}`,
        label: texts.entity(other, true),
        render: (record) => (
          <EntityList
            key={record.id}
            entity={other}
            columns={columns}
            where={{ [relation.field]: record.id }}
            fixed={{ [relation.field]: record.id }}
            {...(other.order === undefined && listed?.sort !== undefined ? { sort: listed.sort } : {})}
          />
        ),
      });
    }
  }

  for (const [key, tab] of Object.entries(module.page.tabs)) {
    tabs.push({
      key,
      label: texts.label(entity.name, key),
      render: (record) =>
        isListTab(tab)
          ? <OwnList tab={tab} record={record} app={app} />
          : <OwnTab component={tab as ComponentType<{ readonly record: AnyRecord }>} record={record} />,
    });
  }

  return tabs;
}

const isListTab = (tab: object): tab is ListTabSpec => 'kind' in tab && tab.kind === 'list';

function OwnTab(
  { component: Component, record }: { component: ComponentType<{ readonly record: AnyRecord }>; record: AnyRecord },
) {
  return <Component record={record} />;
}

type OwnListProps = { tab: ListTabSpec; record: AnyRecord; app: NonNullable<ReturnType<typeof useKit>['app']> };

// A list of another entity a query of the record finds (`listOf()`), with the columns of its module.
function OwnList({ tab, record, app }: OwnListProps) {
  const listed = moduleOf(app, tab.entity)?.[1].list;

  return (
    <EntityList
      key={record.id}
      entity={tab.entity}
      columns={listed?.columns ?? fieldPaths(tab.entity)}
      where={tab.where(record)}
      {...(listed?.sort === undefined ? {} : { sort: listed.sort })}
    />
  );
}

type LinkTabProps = {
  link: AnyEntity;
  field: string;
  side: string;
  target: AnyEntity | undefined;
  columns: readonly string[];
  record: AnyRecord;
  texts: KitTexts;
};

// The records linked to this one, with the link's fields: "New" links one, "Edit" the link's fields, "Remove" the
// link only; "Open" the other record.
function LinkTab({ link, field, side, target, columns, record, texts }: LinkTabProps) {
  const navigateTo = useNavigateTo();

  return (
    <EntityList
      key={record.id}
      entity={link}
      columns={columns}
      where={{ [field]: record.id }}
      fixed={{ [field]: record.id }}
      removeLabel={texts.kit('remove')}
      {...(link.sort === undefined ? {} : { sort: { field: link.sort, direction: 'asc' as const } })}
      {...(target === undefined
        ? {}
        : { open: (row: AnyRecord) => navigateTo(target, String(row[side])) })}
    />
  );
}
