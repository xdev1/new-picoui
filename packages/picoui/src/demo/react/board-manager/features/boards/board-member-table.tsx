import { useFormat } from '../../../kit/index.js';
import type { TableColumns } from '../../../kit/table/index.js';
import { criteriaOf, DataTable, dateRangeFilter, useFindSource, useTableActions } from '../../../kit/table/index.js';
import type { Board, BoardMember, BoardMemberCriteria } from '../../domain/index.js';
import { BOARD_MEMBER_SORT_KEYS } from '../../domain/index.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { PAGE_SIZE_OPTIONS } from '../../shared/shared.js';
import { useMemberService } from '../members/member-data.js';
import { personFilter, roleFilter } from '../members/member-filters.js';
import { useOrganizationService } from '../organizations/organization-data.js';
import { organizationFilter } from '../organizations/organization-filters.js';
import { useBoardService } from './board-data.js';
import { useAddMemberFlow, useChangeRoleFlow, useRemoveMembersFlow } from './board-flows.js';

export { BoardMemberTable };

function useColumns(): TableColumns<BoardMember> {
  const t = useTranslate();
  const format = useFormat();

  return [
    { key: 'name', header: t('boards.columns.person'), width: 2.5, sortable: true },
    {
      key: 'role',
      width: 1.5,
      sortable: true,
      render: (row) => t(`roles.${row.role}`),
    },
    {
      key: 'organization',
      width: 2.5,
      sortable: true,
      hideable: true,
    },
    { key: 'email', width: 3, hideable: true, hidden: true },
    {
      key: 'since',
      header: t('boards.columns.memberSince'),
      width: 1.5,
      sortable: true,
      hideable: true,
      render: (row) => format.day(row.since),
    },
  ];
}

function BoardMemberTable({ board }: { board: Board }) {
  const t = useTranslate();
  const service = useBoardService();

  const source = useFindSource(
    ['boards', 'members', board.id],
    BOARD_MEMBER_SORT_KEYS,
    criteriaOf<BoardMemberCriteria>('text'),
    (...args) => service.findMembers(board.id, ...args),
  );
  const columns = useColumns();
  const members = useMemberService();
  const organizations = useOrganizationService();
  const { deleteAction, editAction, newAction } = useTableActions();
  const addMember = useAddMemberFlow(board.id);
  const changeRole = useChangeRoleFlow();
  const removeMembers = useRemoveMembersFlow(board.name);

  return (
    <DataTable
      labels="boards.columns"
      title={t('modules.members')}
      density="compact"
      searchable
      reloadable
      source={source}
      columns={columns}
      filters={{
        names: { label: t('boards.columns.person'), filter: personFilter(members.suggest) },
        roles: { label: t('boards.columns.role'), filter: roleFilter(t) },
        organizations: { label: t('boards.columns.organization'), filter: organizationFilter(organizations.suggest) },
        since: dateRangeFilter(),
      }}
      actions={[
        newAction(t('boards.addMember'), addMember, { key: 'add' }),
        editAction(changeRole, { label: t('boards.changeRole'), default: true }),
        deleteAction(removeMembers, { key: 'remove', label: t('common.remove') }),
      ]}
      pageSizeOptions={PAGE_SIZE_OPTIONS}
    />
  );
}
