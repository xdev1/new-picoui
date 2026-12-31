import { EntityForm, EntityTable, FormTab, FormTabs, useRouter } from 'app-kit';
import type { ReactElement } from 'react';

import { FormSection, useDialogs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import { OrganizationId } from '../../domain/ids.js';
import { countryName, roleNames, texts } from '../../shared/texts.js';
import { MemberForm } from '../members/member-form.js';

export { OrganizationPage };

type OrganizationPageProps = {
  /** Without it, a new one. */
  id?: OrganizationId | undefined;
};

/** An organization, shown and edited, with its people. */
function OrganizationPage({ id }: OrganizationPageProps): ReactElement {
  const { navigate } = useRouter();

  return (
    <EntityForm
      entity={domain.entities.organization}
      id={id}
      title={(organization) => organization?.name ?? texts.newOrganization}
      remove={{ onDone: () => navigate('/organizations') }}
      onCreated={(organization) => navigate(`/organizations/${organization.id}`)}
      onCancel={() => navigate('/organizations')}
    >
      {(field) => (
        <FormTabs>
          <FormTab name="overview" label={texts.overview}>
            <field.name label={texts.name} />
            <field.description label={texts.description} />
            <field.website label={texts.website} />
            <FormSection heading={texts.address}>
              <field.address.street label={texts.street} />
              <field.address.zipCode label={texts.zipCode} />
              <field.address.city label={texts.city} />
              <field.address.country label={texts.country} labels={countryName} />
            </FormSection>
          </FormTab>
          {id && (
            <FormTab name="people" label={texts.people} modes={['view']}>
              <OrganizationPeople organization={id} />
            </FormTab>
          )}
        </FormTabs>
      )}
    </EntityForm>
  );
}

function OrganizationPeople({ organization }: { organization: OrganizationId }) {
  const { navigate } = useRouter();
  const dialogs = useDialogs();

  return (
    <EntityTable
      entity={domain.entities.person}
      title={texts.people}
      where={{ organization }}
      sort="name"
      columns={{
        name: texts.name,
        email: texts.email,
        'boards.name': texts.boards,
        roles: { label: texts.roles, labels: roleNames },
      }}
      onNew={() =>
        dialogs.form({
          title: texts.newMember,
          content: <MemberForm organization={organization} />,
          buttons: { confirm: texts.save },
        })}
      onOpen={({ id }) => navigate(`/members/${id}`)}
      removable
    />
  );
}
