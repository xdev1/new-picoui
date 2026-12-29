import type { ReactElement, ReactNode } from 'react';
import { Fragment, useRef, useState } from 'react';

import type { TabsElement } from 'picoui';
import { Button, PageHeader, Stack, StatusView, Tab, TabPanel, Tabs } from 'picoui/react';

import type { PageContent, RecordPageOptions } from '../../record/record-page.js';
import { createRecordPage } from '../../record/record-page.js';
import { useWatch } from '../data/queries.js';
import { RecordList } from '../list/entity-list.js';
import { Icon } from '../shared/icons.js';
import { useViewKit } from '../shared/use-view-kit.js';
import { RecordView } from './entity-record.js';

export { RecordPage };

type RecordPageProps = RecordPageOptions<ReactNode>;

/** A record's page (see `createRecordPage()`): its header, then its tabs; or the app's own page. */
function RecordPage(props: RecordPageProps): ReactElement | null {
  const kit = useViewKit();
  const [model] = useState(() => createRecordPage(kit, props));
  const tabs = useRef<TabsElement>(null);

  model.update(kit, props);

  const page = useWatch(model);

  switch (page.kind) {
    case 'pending':
      return null;

    case 'missing':
      return (
        <StatusView
          kind="not-found"
          heading={kit.texts.kit('notFoundTitle')}
          message={kit.texts.kit('notFoundMessage')}
        />
      );

    case 'own':
      return <>{page.content}</>;
  }

  // The path chooses the tab: the user may stay at the one with unsaved changes.
  const changeTab = (key: string) => {
    if (tabs.current !== null) {
      tabs.current.value = page.tab;
    }

    model.openTab(key);
  };

  return (
    <Stack>
      <PageHeader
        heading={page.title}
        badges={page.badges.map(({ key, value }) => <Fragment key={key}>{value}</Fragment>)}
        actions={page.actions.map(({ key, label, icon, disabled, run }) => (
          <Button
            key={key}
            type="button"
            size="small"
            disabled={disabled}
            onClick={() => void run()}
          >
            {icon !== undefined && <Icon name={icon} />}
            {label}
          </Button>
        ))}
      />
      {page.subtitle.length > 0 && (
        <p className="app-kit__record-subtitle">
          {page.subtitle.map(({ key, value }, index) => (
            <Fragment key={key}>
              {index > 0 && ' · '}
              {value}
            </Fragment>
          ))}
        </p>
      )}
      <Tabs ref={tabs} className="app-kit__record-tabs" value={page.tab} onChange={changeTab}>
        {page.tabs.map(({ key, label, icon }) => (
          <Tab key={key} value={key}>
            {icon}
            {label}
          </Tab>
        ))}
        <TabPanel value={page.tab} className="app-kit__record-panel">
          <TabContent key={page.tab} content={page.content} />
        </TabPanel>
      </Tabs>
    </Stack>
  );
}

type TabContentProps = { content: PageContent<ReactNode> };

function TabContent({ content }: TabContentProps): ReactNode {
  switch (content.kind) {
    case 'own':
      return content.content;

    case 'list':
      return <RecordList {...content.list} />;

    case 'record':
      return <RecordView {...content.record} />;
  }
}
