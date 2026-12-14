import type { ReactNode } from 'react';

import { useFormat } from '../../../../kit/index.js';
import type { Folder } from '../../../domain/index.js';
import { ancestorsOf, childrenOf } from '../../../domain/index.js';
import { DetailsList } from './details-list.js';

export { FolderDetails };

type FolderDetailsProps = {
  folder: Folder;
  folders: readonly Folder[];
  items: number;
  favorite?: ReactNode;
};

// What a folder's drawer shows: the favorite's button (`favorite`), then its properties.
function FolderDetails({ folder, folders, items, favorite }: FolderDetailsProps) {
  const format = useFormat();

  return (
    <div className="file-center__column">
      {favorite !== undefined && <div>{favorite}</div>}
      <DetailsList
        rows={[
          ['Folder', ancestorsOf(folders, folder.id).map((ancestor) => ancestor.name).join(' › ')],
          ['Subfolders', String(childrenOf(folders, folder.id).length)],
          ['Items', String(items)],
          ['Owner', folder.owner],
          ['Created', format.dateTime(folder.created)],
        ]}
      />
    </div>
  );
}
