import type { AppHost } from 'app-api';
import { useState, useSyncExternalStore } from 'react';

import { AppFrame, AppRoot, StatusView } from 'picoui/react';

import { SubjectTree } from './subject-tree.js';
import type { Subject } from './subjects.js';

export { SubjectFrame };

type SubjectFrameProps = {
  host: AppHost;
  /** The app's title. */
  heading: string;
  /** Asked at each render: its texts follow the host's language. */
  subjectsOf: () => readonly Subject[];
};

/** An app of subjects: a rail of them, beside it the chosen one's tree and the page of an entry. */
function SubjectFrame({ host, heading, subjectsOf }: SubjectFrameProps) {
  const { basePath } = host;
  const theme = useSyncExternalStore(host.onChange, () => host.theme);
  const pathname = useSyncExternalStore(subscribeToUrl, () => location.pathname);
  const [search, setSearch] = useState('');

  // The host's texts follow the language: a change of it renders anew.
  useSyncExternalStore(host.onChange, () => host.locale);

  const subjects = subjectsOf();
  const [, subjectId = '', entryId = ''] = pathname.slice(basePath.length).split('/');
  const subject = subjects.find(({ id }) => id === (subjectId || subjects[0]?.id));

  // Without one in the URL the first, beside the tree; in a narrow window the tree alone.
  const entry = entryId === '' ? subject?.entries[0] : subject?.entries.find(({ id }) => id === entryId);

  const navigate = (href: string) => {
    setSearch('');
    host.open(href);
  };

  return (
    <AppRoot theme={theme}>
      <AppFrame
        nav="rail"
        heading={heading}
        modules={subjects.map(({ id, label, icon }) => ({
          id,
          label,
          icon,
          href: `${basePath}/${id}`,
        }))}
        active={subject?.id ?? ''}
        homeHref={basePath}
        crumbs={subject === undefined ? [] : [
          { label: subject.label, href: `${basePath}/${subject.id}` },
          ...(entryId !== '' && entry !== undefined ? [{ label: entry.label }] : []),
        ]}
        onNavigate={navigate}
      >
        {subject === undefined
          ? <StatusView kind="not-found" />
          : (
            <div className="configuration" data-view={entryId === '' ? 'tree' : 'page'}>
              <SubjectTree
                subjects={subjects}
                subject={subject}
                activePath={entry === undefined ? '' : `${subject.id}/${entry.id}`}
                basePath={basePath}
                search={search}
                onSearch={setSearch}
                onNavigate={host.open}
              />
              <div key={`${subject.id}/${entryId}`} className="configuration__page">
                {entry?.page ?? <StatusView kind="not-found" />}
              </div>
            </div>
          )}
      </AppFrame>
    </AppRoot>
  );
}

function subscribeToUrl(listener: () => void): () => void {
  window.addEventListener('popstate', listener);

  return () => window.removeEventListener('popstate', listener);
}
