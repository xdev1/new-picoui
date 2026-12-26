import { useNavigate } from '@tanstack/react-router';

import { useFormat } from '../../../../kit/index.js';
import type { TableActions, TableColumns } from '../../../../kit/table/index.js';
import {
  criteriaOf,
  DataTable,
  dateRangeFilter,
  generalAction,
  multiRowAction,
  singleRowAction,
  useFindSource,
  useSavedTableFilters,
  useTableActions,
} from '../../../../kit/table/index.js';
import type { Folder } from '../../../domain/index.js';
import { fileSortKeys, isEditable, ROOT_ID } from '../../../domain/index.js';
import { formatSize } from '../../../shared/lib/format.js';
import { iconImages } from '../../../shared/ui/icons.js';
import { folderLink, useBrowserService } from '../context.js';
import { useSetFavoriteFlow, useShowDetailsFlow } from '../entry-flows.js';
import { fileKindFilter, ownerFilter } from '../folder-filters.js';
import {
  useDownloadEntriesFlow,
  useDownloadNoteFlow,
  useMarkFavoritesFlow,
  useMoveEntriesFlow,
  useNewFolderFlow,
  useRenameEntryFlow,
  useTrashEntriesFlow,
  useUploadFilesFlow,
} from '../folder-flows.js';
import { browserKeys } from '../keys.js';
import { kindLabels } from '../labels.js';
import type { EntryCriteria, EntryRow } from '../service.js';
import { EntryName } from './entry-name.js';

export { FolderTable };

function useColumns(): TableColumns<EntryRow> {
  const format = useFormat();
  const setFavorite = useSetFavoriteFlow();

  return [
    {
      key: 'name',
      header: 'Name',
      width: 4,
      sortable: true,
      render: (row) => <EntryName row={row} onFavorite={(entry, favorite) => setFavorite([entry], favorite)} />,
    },
    {
      key: 'kind',
      header: 'Kind',
      width: 1.7,
      hideable: true,
      render: (row) =>
        row.entry === 'folder' ? (row.folder.storage === true ? 'Storage' : 'Folder') : kindLabels[row.kind],
    },
    {
      key: 'type',
      header: 'Type',
      width: 1.4,
      sortable: true,
      hideable: true,
      render: (row) => (row.entry === 'folder' ? '' : row.type),
    },
    {
      key: 'size',
      header: 'Size',
      width: 1.4,
      sortable: true,
      hideable: true,
      align: 'end',
      render: (row) =>
        row.entry === 'folder' ? (row.size === 1 ? '1 item' : `${row.size} items`) : formatSize(format, row.size),
    },
    {
      key: 'modified',
      header: 'Modified',
      width: 2.2,
      sortable: true,
      hideable: true,
      render: (row) => format.dateTime(row.modified),
    },
    {
      key: 'owner',
      header: 'Owner',
      width: 2,
      sortable: true,
      hideable: true,
    },
  ];
}

type FolderTableProps = {
  folder: Folder;
  folders: readonly Folder[];
  owners: readonly string[];
};

function FolderTable({ folder, folders, owners }: FolderTableProps) {
  const service = useBrowserService();

  const source = useFindSource(
    [...browserKeys.entries(), folder.id],
    fileSortKeys,
    criteriaOf<EntryCriteria>('text'),
    (...args) => service.entries(folder.id, ...args),
  );
  const columns = useColumns();
  const { deleteAction, newAction, openAction } = useTableActions();
  const navigate = useNavigate();
  const showDetails = useShowDetailsFlow(folders);
  const markFavorites = useMarkFavoritesFlow();
  const newFolder = useNewFolderFlow(folder);
  const renameEntry = useRenameEntryFlow();
  const moveEntries = useMoveEntriesFlow(folder, folders);
  const trashEntries = useTrashEntriesFlow();
  const uploadFiles = useUploadFilesFlow(folder);
  const download = useDownloadEntriesFlow();
  const noteDownload = useDownloadNoteFlow();
  const mayEdit = isEditable(folders, folder.id);
  const parent = folders.find((candidate) => candidate.id === folder.parentId);

  const list: TableActions<EntryRow> = [
    // To the parent folder: not in the root; pinned, so it stays while files are selected.
    ...(parent === undefined ? [] : [
      generalAction('up', () => navigate(folderLink(parent.id)), {
        label: 'Up',
        icon: iconImages.up,
        tip: `Up to "${parent.name}"`,
        pinned: true,
      }),
    ]),
    newAction('New folder', newFolder, { key: 'new-folder' }),
    generalAction('upload', uploadFiles, { label: 'Upload', icon: iconImages.upload, variant: 'subtle' }),
    // The default actions (a double click): a folder opens, a file shows its details; "Open" only for folders.
    openAction((row) => navigate(folderLink(row.id)), { visible: (row) => row.entry === 'folder' }),
    singleRowAction('info', showDetails, {
      variant: 'subtle',
      icon: iconImages.info,
      tip: 'Details',
      show: 'both',
      default: true,
    }),
    singleRowAction('rename', renameEntry, { label: 'Rename', icon: iconImages.rename, show: 'both' }),
    multiRowAction('move', moveEntries, { label: 'Move', icon: iconImages.move }),
    deleteAction(trashEntries),
    {
      type: 'menu',
      key: 'favorites',
      tip: 'Favorites',
      variant: 'subtle',
      icon: iconImages.star,
      actions: [
        multiRowAction('favorite-add', (rows) => markFavorites(rows, true), { label: 'Add to favorites' }),
        multiRowAction('favorite-remove', (rows) => markFavorites(rows, false), { label: 'Remove from favorites' }),
      ],
    },
    download === undefined
      ? {
        type: 'menu',
        key: 'download',
        tip: 'Download',
        variant: 'subtle',
        icon: iconImages.download,
        actions: [
          multiRowAction('download-zip', noteDownload, { label: 'Selected items as zip' }),
          multiRowAction('download-tgz', noteDownload, { label: 'Selected items as tar.gz' }),
        ],
      }
      : multiRowAction('download', download, {
        tip: 'Download',
        variant: 'subtle',
        icon: iconImages.download,
      }),
  ];
  const savedFilters = useSavedTableFilters('files');

  return (
    <DataTable
      title={folder.name}
      subtitle={subtitleOf(folder, mayEdit)}
      source={source}
      rowKey="key"
      columns={columns}
      filters={{
        kinds: { label: 'Kind', filter: fileKindFilter },
        modified: dateRangeFilter(),
        owners: { label: 'Owner', filter: ownerFilter(owners) },
      }}
      actions={mayEdit
        ? list
        // A separator has no key and stays: the table shows none at a start or an end.
        : list.filter(
          (action) => !('key' in action) || !['new-folder', 'upload', 'rename', 'move', 'delete'].includes(action.key),
        )}
      savedFilters={savedFilters}
      defaultSort={{ key: 'name', direction: 'asc' }}
      empty={emptyTextOf(folder, mayEdit)}
    />
  );
}

function subtitleOf({ id }: Folder, mayEdit: boolean): string {
  if (id === ROOT_ID) {
    return 'The storages where the folders and files are kept. A double click opens one.';
  }

  return mayEdit
    ? 'Folders first, then files. A double click opens a folder or shows a file\'s details.'
    : 'You may view and download what is in this storage, but not change it.';
}

function emptyTextOf({ id }: Folder, mayEdit: boolean): string {
  if (id === ROOT_ID) {
    return 'There is no storage for you yet. An administrator sets them up.';
  }

  return mayEdit ? 'This folder is empty. Create a folder or upload files.' : 'This folder is empty.';
}
