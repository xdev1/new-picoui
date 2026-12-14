import type { ReactElement } from 'react';
import { Fragment, useState } from 'react';

import { Button, PageHeader, Tab, TabPanel, Tabs } from '../../../../main/react/index.js';
import { PencilIcon, TrashIcon } from '../core/micro-app/icons.js';
import { useTexts } from '../core/micro-app/use-texts.js';
import type { RecordField, RecordPageProps } from './api/page.js';

export { RecordPage };

const OVERVIEW = 'overview';

/**
 * The page of a record: its header (title, subtitle, badges, actions), then tabs: "Overview" (its fields as labels and
 * values, with "Edit" and "Delete") and the record's own (`tabs`, e.g. its related tables). Nothing while it loads
 * the first time; `notFound` when there is no such record.
 */
function RecordPage<R>(
  { record, isPending, notFound, title, subtitle, badges, actions, fields, onEdit, onDelete, tabs = [] }:
    RecordPageProps<R>,
): ReactElement | null {
  const { text } = useTexts();
  const [tab, setTab] = useState(OVERVIEW);

  if (isPending) {
    return null;
  }

  if (record === undefined) {
    return <>{notFound}</>;
  }

  const own = tabs.find((item) => item.key === tab);
  const shown = own === undefined ? OVERVIEW : tab;
  const below = subtitle?.(record);

  // The page header's subtitle is a text: anything else (a link) is the page's own line below the header.
  return (
    <div className="app-kit__record-page">
      <PageHeader
        heading={title(record)}
        subheading={typeof below === 'string' ? below : undefined}
        badges={badges?.(record)}
        actions={actions?.(record)}
      />
      {below !== undefined && typeof below !== 'string' && <p className="app-kit__record-subtitle">{below}</p>}
      <Tabs className="app-kit__record-tabs" value={shown} onChange={setTab}>
        <Tab value={OVERVIEW}>{text('recordOverview')}</Tab>
        {tabs.map((item) => (
          <Tab key={item.key} value={item.key}>
            {item.icon}
            {item.label}
          </Tab>
        ))}
        <TabPanel value={shown} className="app-kit__record-panel">
          {own === undefined
            ? <Overview fields={fields(record)} onEdit={() => onEdit(record)} onDelete={() => onDelete(record)} />
            : own.render(record)}
        </TabPanel>
      </Tabs>
    </div>
  );
}

type OverviewProps = {
  fields: readonly RecordField[];
  onEdit: () => unknown;
  onDelete: () => unknown;
};

// No frame, like the tables of the other tabs: the title and the buttons in one line, like their toolbars.
function Overview({ fields, onEdit, onDelete }: OverviewProps) {
  const { text } = useTexts();

  return (
    <section className="app-kit__overview">
      <div className="app-kit__panel-header">
        <h3 className="app-kit__panel-title">{text('recordOverview')}</h3>
        <div className="app-kit__panel-actions">
          <Button type="button" size="small" onClick={() => void onEdit()}>
            <PencilIcon />
            {text('recordEdit')}
          </Button>
          <Button type="button" size="small" onClick={() => void onDelete()}>
            <TrashIcon />
            {text('recordDelete')}
          </Button>
        </div>
      </div>
      <dl className="app-kit__record-fields">
        {fields.map(([label, value]) => (
          <Fragment key={label}>
            <dt className="app-kit__record-label">{label}</dt>
            <dd className="app-kit__record-value">{value === '' ? '–' : value}</dd>
          </Fragment>
        ))}
      </dl>
    </section>
  );
}
