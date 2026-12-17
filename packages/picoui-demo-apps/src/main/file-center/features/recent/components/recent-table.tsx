import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';

import { AnchorLink, useFormat } from '../../../../kit/index.js';
import type { TableColumns } from '../../../../kit/table/index.js';
import {
  criteriaOf,
  DataTable,
  dateRangeFilter,
  singleRowAction,
  useFindSource,
  useSavedTableFilters,
} from '../../../../kit/table/index.js';
import type { FileCriteria, Folder, MediaFile } from '../../../domain/index.js';
import { ancestorsOf, FILE_SORT_KEYS } from '../../../domain/index.js';
import { formatSize } from '../../../shared/lib/format.js';
import { ICON_IMAGES, kindIcon } from '../../../shared/ui/icons.js';
import {
  browserKeys,
  FavoriteStar,
  fileKindFilter,
  folderLink,
  KIND_LABELS,
  ownerFilter,
  useBrowserService,
  useSetFavoriteFlow,
  useShowFileDetailsFlow,
} from '../../browser/index.js';

export { RecentTable };

const RECENT_DAYS = 30;

function daysAgo(days: number): string {
  const date = new Date();

  date.setDate(date.getDate() - days);

  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0'))
    .join('-');
}

function useColumns(folders: readonly Folder[]): TableColumns<MediaFile> {
  const format = useFormat();
  const setFavorite = useSetFavoriteFlow();

  return [
    {
      key: 'name',
      header: 'Name',
      width: 4,
      sortable: true,
      render: (file) => (
        <span className="file-center__entry" data-kind={file.kind}>
          <span className="file-center__kind">{kindIcon(file.kind)}</span>
          <span className="file-center__truncate">{file.name}</span>
          <FavoriteStar
            favorite={file.favorite === true}
            onChange={(favorite) => setFavorite([{ entry: 'file', id: file.id }], favorite)}
          />
        </span>
      ),
    },
    {
      key: 'folderId',
      header: 'Folder',
      width: 3,
      hideable: true,
      render: (file) => <FolderLink folders={folders} id={file.folderId} />,
    },
    {
      key: 'kind',
      header: 'Kind',
      width: 1.7,
      hideable: true,
      render: (file) => KIND_LABELS[file.kind],
    },
    {
      key: 'size',
      header: 'Size',
      width: 1.4,
      sortable: true,
      hideable: true,
      align: 'end',
      render: (file) => formatSize(format, file.size),
    },
    {
      key: 'modified',
      header: 'Modified',
      width: 2.2,
      sortable: true,
      hideable: true,
      render: (file) => format.dateTime(file.modified),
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

function RecentTable() {
  const service = useBrowserService();
  const savedFilters = useSavedTableFilters('recent');

  const { data: folders = [] } = useQuery({
    queryKey: browserKeys.folders(),
    queryFn: ({ signal }) => service.folders(signal),
  });

  const { data: owners = [] } = useQuery({
    queryKey: browserKeys.owners(),
    queryFn: ({ signal }) => service.owners(signal),
  });
  const columns = useColumns(folders);
  const navigate = useNavigate();
  const showFileDetails = useShowFileDetailsFlow(folders);
  // The start of the table, fixed while it is shown (`defaultFilters` counts only at the start).
  const [defaultFilters] = useState(() => ({ modified: { from: daysAgo(RECENT_DAYS), to: daysAgo(0) } }));

  const source = useFindSource(
    browserKeys.files(),
    FILE_SORT_KEYS,
    criteriaOf<FileCriteria>('text'),
    service.findFiles,
  );

  return (
    <DataTable
      title="Recent"
      subtitle="The files of all folders, the last modified first. A double click shows a file's details."
      source={source}
      columns={columns}
      filters={{
        kinds: { label: 'Kind', filter: fileKindFilter },
        modified: dateRangeFilter(),
        owners: { label: 'Owner', filter: ownerFilter(owners) },
      }}
      actions={[
        singleRowAction('info', showFileDetails, {
          icon: ICON_IMAGES.info,
          tip: 'Details',
          show: 'both',
          default: true,
        }),
        singleRowAction('open-folder', (file: MediaFile) => navigate(folderLink(file.folderId)), {
          icon: ICON_IMAGES.openFolder,
          tip: 'Open folder',
          show: 'both',
        }),
      ]}
      savedFilters={savedFilters}
      defaultSort={{ key: 'modified', direction: 'desc' }}
      defaultFilters={defaultFilters}
      empty="No files were modified in this time."
    />
  );
}

type FolderLinkProps = {
  folders: readonly Folder[];
  id: string;
};

function FolderLink({ folders, id }: FolderLinkProps) {
  const path = ancestorsOf(folders, id).slice(1);

  return (
    <AnchorLink {...folderLink(id)} className="file-center__truncate">
      {path.map((ancestor) => ancestor.name).join(' › ')}
    </AnchorLink>
  );
}
