import type { AppHost } from 'app-api';
import { useState, useSyncExternalStore } from 'react';

import { AppFrame, AppRoot, StatusView } from 'picoui/react';

import { SubjectTree } from './subject-tree.js';
import type { Subject } from './subjects.js';
import { PageChangesContext, usePathname } from './unsaved-changes.js';

export { SubjectFrame };

type SubjectFrameProps = {
  host: AppHost;
  /** The app's title. */
  heading: string;
  /** The URL of its icon, an SVG. */
  icon: string;
  /** Asked at each render: its texts follow the host's language. */
  subjectsOf: () => readonly Subject[];
};

/** An app of subjects: a rail of them, beside it the chosen one's tree and the page of an entry. */
function SubjectFrame(props: SubjectFrameProps) {
  const { host } = props;
  const theme = useSyncExternalStore(host.onChange, () => host.theme);

  return (
    <AppRoot theme={theme}>
      <Subjects {...props} />
    </AppRoot>
  );
}

// Inside the `AppRoot`, whose dialogs it uses.
function Subjects({ host, heading, icon, subjectsOf }: SubjectFrameProps) {
  const { basePath } = host;
  const [changes] = useState(() => ({ host, forms: new Set<object>() }));
  const pathname = usePathname(changes.forms);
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
    <PageChangesContext value={changes}>
      <AppFrame
        nav="rail"
        heading={heading}
        icon={<span className="configuration-icon" style={{ maskImage: `url(${JSON.stringify(icon)})` }} />}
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
    </PageChangesContext>
  );
}
