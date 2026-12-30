import { EntityTable, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { person } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { MembersPage };

/** Everyone who can be on a board, by their names. */
function MembersPage(): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityTable
      entity={person}
      title={t('members')}
      subtitle={t('membersSubtitle')}
      name="members"
      sort="name"
      columns={{
        name: t('name'),
        organization: t('organization'),
        email: { label: t('email'), hidden: true },
        boards: t('boards'),
        roles: t('roles'),
      }}
      onOpen={({ id }) => navigateTo(person, id)}
      onNew={() => navigateTo(person, 'new')}
      removable
    />
  );
}
