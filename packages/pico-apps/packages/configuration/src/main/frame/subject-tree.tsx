import type { NavTreeItem } from 'picoui/react';
import { NavTree, Stack, Text, TextField } from 'picoui/react';

import type { Subject } from './subjects.js';
import { matchesOf } from './subjects.js';

export { SubjectTree };

type SubjectTreeProps = {
  subjects: readonly Subject[];
  subject: Subject;
  /** `<subject>/<entry>`, also the end of its URL. */
  activePath: string;
  basePath: string;
  search: string;
  onSearch: (search: string) => void;
  onNavigate: (href: string) => void;
};

/** The entries of a subject; while something is searched, the matches in all of them, each subject a folder. */
function SubjectTree(
  { subjects, subject, activePath, basePath, search, onSearch, onNavigate }: SubjectTreeProps,
) {
  const isSearching = search.trim() !== '';
  const shown = isSearching ? matchesOf(subjects, search) : [subject];

  const items = shown.flatMap(({ id, label: folder, entries }) =>
    entries.map((entry): NavTreeItem => {
      const path = `${id}/${entry.id}`;

      return {
        id: path,
        label: entry.label,
        href: `${basePath}/${path}`,
        ...(entry.icon === undefined ? {} : { icon: entry.icon }),
        ...(isSearching ? { folder } : entry.group === undefined ? {} : { group: entry.group }),
      };
    })
  );

  return (
    <nav className="configuration__tree" aria-label={subject.label}>
      <NavTree
        items={items}
        folders={isSearching ? shown.map(({ label, icon }) => ({ name: label, icon })) : []}
        active={activePath}
        onNavigate={(_id, href) => onNavigate(href)}
        topContent={
          <Stack gap="small">
            <TextField
              className="configuration__search"
              label="Search"
              placeholder="Search everything"
              clearable
              value={search}
              onChange={onSearch}
              onKeyDown={({ key }) => {
                const first = items[0];

                if (key === 'Enter' && isSearching && first !== undefined) {
                  onNavigate(first.href);
                } else if (key === 'Escape') {
                  onSearch('');
                }
              }}
            />
            {isSearching && items.length === 0 && <Text>Nothing matches your search.</Text>}
          </Stack>
        }
      />
    </nav>
  );
}
