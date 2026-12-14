import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useMemo, useState } from 'react';

import type { TreeViewNode } from '../../../../../../main/index.js';
import { TreeView } from '../../../../../../main/react/index.js';
import type { Folder } from '../../../domain/index.js';
import { ancestorsOf, childrenOf, ROOT_ID } from '../../../domain/index.js';
import { appIcons, ICON_IMAGES } from '../../../shared/ui/icons.js';
import { useBrowserService } from '../context.js';
import { browserKeys } from '../keys.js';

export { FolderTree, toTreeNodes };

// The folders as the nodes of a tree view, from a folder down (by name), with a storage's or a folder's outline icon
// (the table's folders are filled); `disabled`: the folders that cannot be chosen.
function toTreeNodes(folders: readonly Folder[], id: string, disabled?: (id: string) => boolean): TreeViewNode[] {
  return childrenOf(folders, id)
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
    .map((folder) => ({
      id: folder.id,
      label: folder.name,
      icon: folder.storage === true ? ICON_IMAGES.storage : ICON_IMAGES.treeFolder,
      ...(disabled?.(folder.id) === true ? { disabled: true } : {}),
      children: toTreeNodes(folders, folder.id, disabled),
    }));
}

type FolderTreeProps = {
  current: string;
  onOpen: (id: string) => void;
};

// The tree of all folders (the left column): the storages on top (without the root, "Files", which the breadcrumb's
// "Files" opens), their folders below them. The open folder is selected, and the path to it is expanded (also when
// it is opened from the table or the breadcrumb). A click opens a folder; its chevron (or a click on the open folder)
// expands or collapses it.
function FolderTree({ current, onOpen }: FolderTreeProps): ReactElement {
  const service = useBrowserService();

  const { data: folders } = useQuery({
    queryKey: browserKeys.folders(),
    queryFn: ({ signal }) => service.folders(signal),
  });

  const nodes = useMemo(() => (folders === undefined ? [] : toTreeNodes(folders, ROOT_ID)), [folders]);
  // The app owns which folders are expanded: what the user expanded, and always the path to the open folder.
  const [toggled, setToggled] = useState<readonly string[]>([]);

  const path = useMemo(
    () => (folders === undefined ? [] : ancestorsOf(folders, current).slice(0, -1).map((folder) => folder.id)),
    [folders, current],
  );

  const expanded = useMemo(() => [...new Set([...toggled, ...path])], [toggled, path]);
  // "Collapse all" collapses everything but the path to the open folder: there is something to collapse while another
  // folder is expanded. Otherwise the button is invisible, but keeps its place (the tree does not jump).
  const collapsible = expanded.some((id) => !path.includes(id));

  return (
    <>
      <div className="file-center__tree-header">
        <span className="file-center__caption">Folders</span>
        <button
          type="button"
          className="file-center__icon-button"
          disabled={!collapsible}
          data-hidden={collapsible ? undefined : ''}
          title="Collapse all"
          aria-label="Collapse all"
          onClick={() => setToggled([])}
        >
          {appIcons.collapseAll}
        </button>
      </div>
      {folders === undefined
        ? <p className="file-center__muted">Loading …</p>
        : (
          <TreeView
            nodes={nodes}
            label="Folders"
            selected={current}
            expanded={expanded}
            onSelect={onOpen}
            onToggle={setToggled}
          />
        )}
    </>
  );
}
