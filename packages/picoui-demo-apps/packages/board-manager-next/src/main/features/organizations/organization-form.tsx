import type { RecordTabProps } from 'app-kit';
import { EntityForm, EntityTable, FormTab, FormTabs, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { FormSection, useDialogs } from 'picoui/react';

import { organization, person } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { MemberForm } from '../members/member-form.js';

export { OrganizationForm };

type OrganizationProps = RecordTabProps<typeof organization>;

/** An organization, shown and edited, with its people; without a record, a new one. */
function OrganizationForm({ record }: Partial<OrganizationProps>): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityForm
      entity={organization}
      id={record?.id}
      title={(each) => each?.name ?? t('newOrganization')}
      remove={{ onDone: () => navigateTo(organization) }}
      onCreated={({ id }) => navigateTo(organization, id)}
      onCancel={() => navigateTo(organization)}
    >
      {(field) => (
        <FormTabs>
          <FormTab name="overview" label={t('overview')}>
            <field.name label={t('name')} />
            <field.description label={t('description')} />
            <field.website label={t('website')} />
            <FormSection heading={t('address')}>
              <field.address.street label={t('street')} />
              <field.address.zipCode label={t('zipCode')} />
              <field.address.city label={t('city')} />
              <field.address.country label={t('country')} />
            </FormSection>
          </FormTab>
          {record && (
            <FormTab name="people" label={t('people')} modes={['view']}>
              <OrganizationPeople record={record} />
            </FormTab>
          )}
        </FormTabs>
      )}
    </EntityForm>
  );
}

function OrganizationPeople({ record }: OrganizationProps) {
  const t = useText();
  const navigateTo = useNavigateTo();
  const dialogs = useDialogs();

  return (
    <EntityTable
      entity={person}
      title={t('people')}
      subtitle={t('organizationPeopleSubtitle', { title: record.name })}
      where={{ organization: record.id }}
      sort="name"
      columns={{
        name: t('name'),
        email: { label: t('email'), hidden: true },
        boards: t('boards'),
        roles: t('roles'),
      }}
      onNew={() =>
        dialogs.form({
          title: t('newMember'),
          content: <MemberForm organization={record.id} />,
          buttons: { confirm: t('save') },
        })}
      onOpen={({ id }) => navigateTo(person, id)}
      removable
    />
  );
}
