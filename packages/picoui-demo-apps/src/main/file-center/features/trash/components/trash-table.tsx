import { useFormat } from '../../../../kit/index.js';
import type { TableColumns } from '../../../../kit/table/index.js';
import { DataTable, generalAction, multiRowAction, useFindSource } from '../../../../kit/table/index.js';
import { formatSize } from '../../../shared/lib/format.js';
import { appIcons, iconImages, kindIcon } from '../../../shared/ui/icons.js';
import type { TrashRow } from '../../browser/index.js';
import { browserKeys, kindLabels, trashSortKeys, useBrowserService } from '../../browser/index.js';
import { useEmptyTrashFlow, usePurgeFlow, useRestoreFlow } from '../trash-flows.js';

export { TrashTable };

function useColumns(): TableColumns<TrashRow> {
  const format = useFormat();

  return [
    {
      key: 'name',
      header: 'Name',
      width: 4,
      sortable: true,
      render: (row) => (
        <span className="file-center__entry" data-kind={row.kind}>
          <span className="file-center__kind">{row.kind === 'folder' ? appIcons.folder : kindIcon(row.kind)}</span>
          <span className="file-center__truncate">{row.name}</span>
        </span>
      ),
    },
    { key: 'from', header: 'Deleted from', width: 3, sortable: true, hideable: true },
    {
      key: 'kind',
      header: 'Kind',
      width: 1.7,
      hideable: true,
      render: (row) => (row.kind === 'folder' ? 'Folder' : kindLabels[row.kind]),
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
      key: 'deletedAt',
      header: 'Deleted',
      width: 2.2,
      sortable: true,
      hideable: true,
      render: (row) => format.dateTime(row.deletedAt),
    },
    { key: 'owner', header: 'Owner', width: 2, sortable: true, hideable: true },
  ];
}

function TrashTable() {
  const service = useBrowserService();
  const source = useFindSource(browserKeys.trash(), trashSortKeys, (query) => query.search, service.trash);
  const columns = useColumns();
  const emptyTrash = useEmptyTrashFlow();
  const restore = useRestoreFlow();
  const purge = usePurgeFlow();

  return (
    <DataTable
      title="Trash"
      subtitle="What was deleted in Files, the last deleted first. Restore puts it back where it was."
      source={source}
      rowKey="key"
      columns={columns}
      actions={[
        generalAction('empty', emptyTrash, { label: 'Empty trash', icon: iconImages.trash, variant: 'danger' }),
        multiRowAction('restore', restore, { label: 'Restore', icon: iconImages.restore }),
        multiRowAction('purge', purge, { label: 'Delete permanently', icon: iconImages.trash, variant: 'danger' }),
      ]}
      defaultSort={{ key: 'deletedAt', direction: 'desc' }}
      empty="The trash is empty."
    />
  );
}
