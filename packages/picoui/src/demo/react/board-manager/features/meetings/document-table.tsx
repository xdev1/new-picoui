import { useFormat } from '../../../kit/index.js';
import type { TableColumns } from '../../../kit/table/index.js';
import {
  criteriaOf,
  DataTable,
  dateRangeFilter,
  generalAction,
  singleRowAction,
  textFilter,
  useFindSource,
  useTableActions,
} from '../../../kit/table/index.js';
import type { DocumentCriteria, Meeting, MeetingDocument } from '../../domain/index.js';
import { DOCUMENT_SORT_KEYS } from '../../domain/index.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { formatSize, ICON_IMAGES, PAGE_SIZE_OPTIONS } from '../../shared/shared.js';
import {
  useDeleteDocumentsFlow,
  useDownloadDocumentFlow,
  useRenameDocumentFlow,
  useUploadDocumentsFlow,
} from './document-flows.js';
import { useMeetingService } from './meeting-data.js';
import { documentTypeFilter } from './meeting-filters.js';

export { DocumentTable };

function useColumns(): TableColumns<MeetingDocument> {
  const t = useTranslate();
  const format = useFormat();

  return [
    { key: 'name', header: t('meetings.documents.columns.document'), width: 3.5, sortable: true },
    { key: 'type', width: 1, sortable: true },
    {
      key: 'size',
      width: 1.2,
      sortable: true,
      align: 'end',
      render: (row) => formatSize(format, row.size),
    },
    { key: 'user', width: 2, sortable: true },
    {
      key: 'uploaded',
      width: 2,
      sortable: true,
      render: (row) => format.dateTime(row.uploaded),
    },
  ];
}

function DocumentTable({ meeting }: { meeting: Meeting }) {
  const t = useTranslate();
  const service = useMeetingService();

  const source = useFindSource(
    ['meetings', 'documents', meeting.id],
    DOCUMENT_SORT_KEYS,
    criteriaOf<DocumentCriteria>('text'),
    (...args) => service.findDocuments(meeting.id, ...args),
  );
  const columns = useColumns();
  const { deleteAction } = useTableActions();
  const uploadDocuments = useUploadDocumentsFlow(meeting);
  const downloadDocument = useDownloadDocumentFlow();
  const renameDocument = useRenameDocumentFlow();
  const deleteDocuments = useDeleteDocumentsFlow();

  return (
    <DataTable
      labels="meetings.documents.columns"
      title={t('meetings.documents.title')}
      subtitle={t('meetings.documents.subtitle')}
      density="compact"
      searchable
      reloadable
      source={source}
      columns={columns}
      filters={{
        name: textFilter(),
        types: { label: t('meetings.documents.columns.type'), filter: documentTypeFilter },
        uploaded: dateRangeFilter(),
      }}
      actions={[
        generalAction('upload', uploadDocuments, {
          label: t('meetings.documents.upload'),
          icon: ICON_IMAGES.upload,
          variant: 'primary',
        }),
        singleRowAction('download', downloadDocument, {
          label: t('meetings.documents.download'),
          show: 'toolbar',
          default: true,
        }),
        deleteAction(deleteDocuments, { key: 'delete-selected' }),
        singleRowAction('rename', renameDocument, {
          icon: ICON_IMAGES.edit,
          tip: t('meetings.documents.renameTitle'),
          label: t('meetings.documents.rename'),
          show: 'column',
        }),
        singleRowAction('delete', (row: MeetingDocument) => deleteDocuments([row]), {
          icon: ICON_IMAGES.remove,
          tip: t('meetings.documents.deleteTip'),
          show: 'column',
          contextMenu: false,
        }),
      ]}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      defaultSort={{ key: 'uploaded', direction: 'asc' }}
    />
  );
}
