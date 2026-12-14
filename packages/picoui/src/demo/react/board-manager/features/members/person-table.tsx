import { useNavigate } from '@tanstack/react-router';

import { AnchorLink } from '../../../kit/index.js';
import type { TableColumns } from '../../../kit/table/index.js';
import {
  criteriaOf,
  DataTable,
  useFindSource,
  useSavedTableFilters,
  useTableActions,
} from '../../../kit/table/index.js';
import type { PersonCriteria, PersonSummary } from '../../domain/index.js';
import { PERSON_SORT_KEYS } from '../../domain/index.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { useBoardList } from '../boards/board-data.js';
import { boardFilter } from '../boards/board-filters.js';
import { useOrganizationService } from '../organizations/organization-data.js';
import { organizationFilter } from '../organizations/organization-filters.js';
import { useMemberService } from './member-data.js';
import { personFilter } from './member-filters.js';
import { useMemberFlows } from './member-flows.js';

export { memberLink, PersonTable };

const memberLink = (person: { id: string }) => ({ to: '/members/$personId', params: { personId: person.id } }) as const;

type PersonTableProps = {
  organizationId?: string;
  title: string;
  subtitle: string;
};

function useColumns(organizationId: string | undefined): TableColumns<PersonSummary> {
  const t = useTranslate();

  return [
    {
      key: 'name',
      header: t('members.columns.person'),
      width: 2.5,
      sortable: true,
      render: (row) => <AnchorLink {...memberLink(row)}>{row.name}</AnchorLink>,
    },
    {
      key: 'organization',
      width: 2.5,
      sortable: true,
      hideable: true,
      hidden: organizationId !== undefined,
    },
    { key: 'email', width: 3, hideable: true, hidden: true },
    {
      key: 'boards',
      width: 4,
      hideable: true,
      wrap: true,
      render: (row) => row.boards.join(', '),
    },
    {
      key: 'roles',
      width: 2,
      hideable: true,
      // The stored roles ("Chair, Member") in the current language.
      render: (row) => row.roles.map((role) => t(`roles.${role}`)).join(', '),
    },
  ];
}

function PersonTable({ organizationId, title, subtitle }: PersonTableProps) {
  const t = useTranslate();
  const navigate = useNavigate();
  const { deleteAction, editAction, newAction, openAction } = useTableActions();
  const members = useMemberService();
  const organizations = useOrganizationService();
  const boards = useBoardList();
  const flows = useMemberFlows(organizationId);
  const savedFilters = useSavedTableFilters('members');
  const toCriteria = criteriaOf<PersonCriteria>('text');
  const columns = useColumns(organizationId);

  const source = useFindSource(
    ['people', 'people', organizationId ?? ''],
    PERSON_SORT_KEYS,
    (query) => ({ ...toCriteria(query), organizationId }),
    members.find,
  );

  return (
    <DataTable
      title={title}
      subtitle={subtitle}
      labels="members.columns"
      source={source}
      columns={columns}
      filters={{
        names: { label: t('members.columns.person'), filter: personFilter(members.suggest) },
        organizations: { label: t('members.columns.organization'), filter: organizationFilter(organizations.suggest) },
        boards: boardFilter(boards),
      }}
      actions={[
        newAction(t('members.new'), flows.create),
        openAction((row: PersonSummary) => navigate(memberLink(row))),
        editAction(flows.edit),
        deleteAction(flows.remove),
      ]}
      savedFilters={organizationId === undefined ? savedFilters : undefined}
    />
  );
}
