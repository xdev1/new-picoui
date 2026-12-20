import { useNavigate } from '@tanstack/react-router';

import { AnchorLink, useFormat } from '../../../kit/index.js';
import type { TableColumn, TableColumns } from '../../../kit/table/index.js';
import {
  criteriaOf,
  DataTable,
  dateRangeFilter,
  singleRowAction,
  textFilter,
  useFindSource,
  useSavedTableFilters,
  useTableActions,
} from '../../../kit/table/index.js';
import type { MeetingCriteria, MeetingSummary } from '../../domain/index.js';
import { MEETING_SORT_KEYS } from '../../domain/index.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { PAGE_SIZE_OPTIONS } from '../../shared/shared.js';
import { useBoardList } from '../boards/board-data.js';
import { boardFilter } from '../boards/board-filters.js';
import { MinutesBadge, StatusBadge } from './meeting-components.js';
import { useMeetingService } from './meeting-data.js';
import { meetingStatusFilter, minutesFilter } from './meeting-filters.js';
import { useCancelMeetingFlow, useMeetingFlows } from './meeting-flows.js';

export { MeetingTable };

// Which meetings a list shows: of a board, of a person's boards, or (neither) of all boards.
type MeetingList = {
  boardId?: string;
  personId?: string;
};

function useColumns({ boardId }: MeetingList): TableColumns<MeetingSummary> {
  const t = useTranslate();
  const format = useFormat();

  return [
    {
      key: 'start',
      header: t('meetings.columns.date'),
      width: 2,
      sortable: true,
      render: (row) => format.dateTime(row.start),
    },
    {
      key: 'title',
      header: t('meetings.columns.meeting'),
      width: 3,
      sortable: true,
      render: (row) => <AnchorLink to="/meetings/$meetingId" params={{ meetingId: row.id }}>{row.title}</AnchorLink>,
    },
    ...(boardId === undefined
      ? [
        {
          key: 'board',
          width: 2.5,
          sortable: true,
          hideable: true,
        } satisfies TableColumn<MeetingSummary>,
      ]
      : []),
    {
      key: 'location',
      width: 2,
      hideable: true,
      hidden: boardId === undefined,
    },
    {
      key: 'status',
      width: 1.3,
      sortable: true,
      hideable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'minutesApproved',
      header: t('meetings.columns.minutes'),
      width: 1.3,
      hideable: true,
      render: (row) => <MinutesBadge meeting={row} />,
    },
    {
      key: 'items',
      width: 1.1,
      sortable: true,
      hideable: true,
      align: 'end',
    },
    {
      key: 'documents',
      width: 1,
      sortable: true,
      hideable: true,
      hidden: true,
      align: 'end',
    },
  ];
}

type MeetingTableProps = {
  boardId?: string;
  personId?: string;
  title: string;
  subtitle: string;
};

function MeetingTable({ boardId, personId, title, subtitle }: MeetingTableProps) {
  const service = useMeetingService();
  const toCriteria = criteriaOf<MeetingCriteria>('text');

  const source = useFindSource(
    ['meetings', 'meetings', boardId ?? '', personId ?? ''],
    MEETING_SORT_KEYS,
    (query) => ({ ...toCriteria(query), boardId, personId }),
    service.find,
  );
  const columns = useColumns({ boardId });
  const t = useTranslate();
  const boards = useBoardList();
  const list = { boardId, personId };
  const { deleteAction, editAction, newAction, openAction } = useTableActions();
  const navigate = useNavigate();
  const flows = useMeetingFlows(list);
  const cancelMeeting = useCancelMeetingFlow();
  const savedFilters = useSavedTableFilters('meetings');
  const main = boardId === undefined && personId === undefined;

  return (
    <DataTable
      labels="meetings.columns"
      title={title}
      subtitle={subtitle}
      density="compact"
      filterPlacement="dialog"
      searchable
      reloadable
      source={source}
      columns={columns}
      filters={{
        start: dateRangeFilter(),
        title: textFilter(),
        ...(boardId === undefined
          ? { boards: { label: t('meetings.columns.board'), filter: boardFilter(boards) } }
          : {}),
        location: textFilter(),
        statuses: { label: t('meetings.columns.status'), filter: meetingStatusFilter(t) },
        minutes: { label: t('meetings.columns.minutes'), filter: minutesFilter(t) },
      }}
      actions={[
        newAction(t('meetings.new'), flows.create),
        openAction((row: MeetingSummary) => navigate({ to: '/meetings/$meetingId', params: { meetingId: row.id } })),
        editAction(flows.edit),
        singleRowAction('cancel', cancelMeeting, { label: t('meetings.cancel'), show: 'toolbar' }),
        deleteAction(flows.remove),
      ]}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      defaultSort={{ key: 'start', direction: 'desc' }}
      savedFilters={main ? savedFilters : undefined}
    />
  );
}
