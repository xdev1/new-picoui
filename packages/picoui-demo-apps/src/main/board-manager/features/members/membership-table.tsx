import { useNavigate } from '@tanstack/react-router';

import { AnchorLink, useFormat } from '../../../kit/index.js';
import type { TableColumns } from '../../../kit/table/index.js';
import { DataTable, useFindSource, useTableActions } from '../../../kit/table/index.js';
import type { PersonMembership } from '../../domain/index.js';
import { personMembershipSortKeys } from '../../domain/index.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { pageSizeOptions } from '../../shared/shared.js';
import { useMemberService } from './member-data.js';

export { MembershipTable };

function useColumns(): TableColumns<PersonMembership> {
  const t = useTranslate();
  const format = useFormat();

  return [
    {
      key: 'board',
      width: 3,
      sortable: true,
      render: (row) => <AnchorLink to="/boards/$boardId" params={{ boardId: row.boardId }}>{row.board}</AnchorLink>,
    },
    {
      key: 'role',
      width: 2,
      sortable: true,
      render: (row) => t(`roles.${row.role}`),
    },
    {
      key: 'since',
      width: 2,
      sortable: true,
      render: (row) => format.day(row.since),
    },
  ];
}

function MembershipTable({ personId }: { personId: string }) {
  const t = useTranslate();
  const service = useMemberService();

  const source = useFindSource(
    ['people', 'boards', personId],
    personMembershipSortKeys,
    (query) => query.search.trim() || undefined,
    (...args) => service.findMemberships(personId, ...args),
  );
  const columns = useColumns();
  const { openAction } = useTableActions();
  const navigate = useNavigate();

  return (
    <DataTable
      labels="members.columns"
      title={t('modules.boards')}
      subtitle={t('members.boardsSubtitle')}
      searchable={false}
      density="compact"
      reloadable
      source={source}
      columns={columns}
      actions={[
        openAction((row: PersonMembership) => navigate({ to: '/boards/$boardId', params: { boardId: row.boardId } }), {
          tip: t('members.openBoard'),
        }),
      ]}
      pageSizeOptions={pageSizeOptions}
      footer="auto"
    />
  );
}
