import { constant } from '../../main/components/shared/utils.js';
import type { TreeViewNode } from '../../main/index.js';
import { icon } from '../top-bar/data.js';

export { FOLDER_IDS, FOLDERS };

// Tabler's icons (MIT): `server-2` (a storage), `folder`.
const STORAGE = icon(
  `<path d='M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 15a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM7 8v.01M7 16v.01M11 8h6M11 16h6'/>`,
);

const FOLDER = icon(`<path d='M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2'/>`);

const folder = (id: string, label: string, children: readonly TreeViewNode[] = []): TreeViewNode => ({
  id,
  label,
  icon: FOLDER,
  children,
});

// The demo's tree: storages with their folders.
const FOLDERS: readonly TreeViewNode[] = constant([
  {
    id: 'share',
    label: 'Company share',
    icon: STORAGE,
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
    icon: STORAGE,
    children: [folder('photos', 'Photos'), folder('videos', 'Videos'), folder('audio', 'Audio')],
  },
  { id: 'archive', label: 'Archive', icon: STORAGE },
]);

const idsOf = (nodes: readonly TreeViewNode[]): string[] =>
  nodes.flatMap((node) => [node.id, ...idsOf(node.children ?? [])]);

// The ids of all its nodes.
const FOLDER_IDS: readonly string[] = constant(idsOf(FOLDERS));
