import { constant } from '../../main/components/shared/utils.js';
import type { TreeViewNode } from '../../main/index.js';
import { icon } from '../top-bar/data.js';

export { folderIcon, folderIds, folders, storageIcon };

// Tabler's icons (MIT): `server-2` (a storage), `folder`.
const storageIcon = icon(
  `<path d='M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 15a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM7 8v.01M7 16v.01M11 8h6M11 16h6'/>`,
);

const folderIcon = icon(`<path d='M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2'/>`);

const folder = (id: string, label: string, children: readonly TreeViewNode[] = []): TreeViewNode => ({
  id,
  label,
  icon: folderIcon,
  children,
});

// The demo's tree: storages with their folders.
const folders: readonly TreeViewNode[] = constant([
  {
    id: 'share',
    label: 'Company share',
    icon: storageIcon,
    children: [
      folder('documents', 'Documents', [folder('contracts', 'Contracts'), folder('templates', 'Templates')]),
      folder('marketing', 'Marketing', [
        folder('brand', 'Brand assets', [folder('logos', 'Logos'), folder('fonts', 'Fonts')]),
        folder('campaigns', 'Campaigns'),
      ]),
      folder('projects', 'Projects'),
    ],
  },
  {
    id: 'media',
    label: 'Media library',
    icon: storageIcon,
    children: [folder('photos', 'Photos'), folder('videos', 'Videos'), folder('audio', 'Audio')],
  },
  { id: 'archive', label: 'Archive', icon: storageIcon },
]);

const idsOf = (nodes: readonly TreeViewNode[]): string[] =>
  nodes.flatMap(({ id, children = [] }) => children.length === 0 ? [] : [id, ...idsOf(children)]);

// The ids of the nodes that expand: those with nodes below them.
const folderIds: readonly string[] = constant(idsOf(folders));
