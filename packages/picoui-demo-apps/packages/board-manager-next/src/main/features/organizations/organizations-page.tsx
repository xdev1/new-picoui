import { EntityTable, useRouter, useSavedFilters } from 'app-kit';
import type { ReactElement } from 'react';

import { domain } from '../../domain/domain.js';
import { countryName, texts } from '../../shared/texts.js';

export { OrganizationsPage };

/** All organizations, by their names. */
function OrganizationsPage(): ReactElement {
  const { navigate } = useRouter();
  const savedFilters = useSavedFilters('board-manager-next:organizations');

  return (
    <EntityTable
      entity={domain.entities.organization}
      title={texts.organizations}
      subtitle={texts.organizationsSubtitle}
      sort="name"
      columns={{
        name: texts.name,
        description: { label: texts.description, hidden: true },
        'address.city': texts.city,
        'address.country': { label: texts.country, labels: countryName },
        website: texts.website,
        people: texts.people,
      }}
      onOpen={({ id }) => navigate(`/organizations/${id}`)}
      onNew={() => navigate('/organizations/new')}
      savedFilters={savedFilters}
      removable
    />
  );
}
