import { createFileRoute, useNavigate } from '@tanstack/react-router';

import { AnchorLink, useFormat } from '../../../kit/index.js';
import type { TableColumns } from '../../../kit/table/index.js';
import {
  criteriaOf,
  DataTable,
  dateRangeFilter,
  textFilter,
  useFindSource,
  useSavedTableFilters,
  useTableActions,
} from '../../../kit/table/index.js';
import type { BoardCriteria, BoardSummary } from '../../domain/index.js';
import { BOARD_SORT_KEYS } from '../../domain/index.js';
import { useBoardService } from '../../features/boards/board-data.js';
import { useBoardFlows } from '../../features/boards/board-flows.js';
import { useMemberService } from '../../features/members/member-data.js';
import { personFilter } from '../../features/members/member-filters.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { PAGE_SIZE_OPTIONS } from '../../shared/shared.js';

export const Route = createFileRoute('/boards/')({ component: BoardTable });

function useColumns(): TableColumns<BoardSummary> {
  const t = useTranslate();
  const format = useFormat();

  return [
    {
      key: 'name',
      header: t('boards.columns.board'),
      width: 3,
      sortable: true,
      render: (row) => <AnchorLink to="/boards/$boardId" params={{ boardId: row.id }}>{row.name}</AnchorLink>,
    },
    { key: 'description', width: 4, hideable: true, hidden: true, wrap: true },
    { key: 'chair', width: 2, sortable: true, hideable: true },
    { key: 'members', width: 1, sortable: true, hideable: true, align: 'end' },
    { key: 'meetings', width: 1, sortable: true, hideable: true, align: 'end' },
    {
      key: 'nextMeeting',
      width: 2,
      sortable: true,
      hideable: true,
      render: (row) => format.dateTime(row.nextMeeting),
    },
  ];
}

function BoardTable() {
  const t = useTranslate();
  const service = useBoardService();

  const source = useFindSource(
    ['boards'],
    BOARD_SORT_KEYS,
    criteriaOf<BoardCriteria>('text'),
    service.find,
  );
  const columns = useColumns();
  const members = useMemberService();
  const { deleteAction, editAction, newAction, openAction } = useTableActions();
  const navigate = useNavigate();
  const flows = useBoardFlows();
  const savedFilters = useSavedTableFilters('boards');

  return (
    <DataTable
      labels="boards.columns"
      title={t('modules.boards')}
      subtitle={t('boards.listSubtitle')}
      density="compact"
      searchable
      reloadable
      source={source}
      columns={columns}
      filters={{
        name: textFilter(),
        chairs: { label: t('boards.columns.chair'), filter: personFilter(members.suggest) },
        nextMeeting: dateRangeFilter(),
      }}
      actions={[
        newAction(t('boards.new'), flows.create),
        openAction((row: BoardSummary) => navigate({ to: '/boards/$boardId', params: { boardId: row.id } })),
        editAction(flows.edit),
        deleteAction(flows.remove),
      ]}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
      savedFilters={savedFilters}
      defaultSort={{ key: 'name', direction: 'asc' }}
    />
  );
}
