import { EntityTable, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { organization } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { OrganizationsPage };

/** All organizations, by their names. */
function OrganizationsPage(): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityTable
      entity={organization}
      title={t('organizations')}
      subtitle={t('organizationsSubtitle')}
      name="organizations"
      sort="name"
      columns={{
        name: t('name'),
        description: { label: t('description'), hidden: true },
        'address.city': t('city'),
        'address.country': t('country'),
        website: t('website'),
        people: t('people'),
      }}
      onOpen={({ id }) => navigateTo(organization, id)}
      onNew={() => navigateTo(organization, 'new')}
      removable
    />
  );
}
