import { EntityTable, useRouter, useSavedFilters } from 'app-kit';
import type { ReactElement } from 'react';

import { domain } from '../../domain/domain.js';
import { roleNames, texts } from '../../shared/texts.js';

export { MembersPage };

/** Everyone who can be on a board, by their names. */
function MembersPage(): ReactElement {
  const { navigate } = useRouter();
  const savedFilters = useSavedFilters('board-manager-next:members');

  return (
    <EntityTable
      entity={domain.entities.person}
      title={texts.members}
      subtitle={texts.membersSubtitle}
      sort="name"
      columns={{
        name: texts.name,
        'organization.name': texts.organization,
        email: { label: texts.email, hidden: true },
        'boards.name': texts.boards,
        roles: { label: texts.roles, labels: roleNames },
      }}
      onOpen={({ id }) => navigate(`/members/${id}`)}
      onNew={() => navigate('/members/new')}
      savedFilters={savedFilters}
      removable
    />
  );
}
