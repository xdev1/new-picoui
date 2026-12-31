import { EntityForm, FormTab, FormTabs, PathLink, useRouter } from 'app-kit';
import type { ReactElement } from 'react';
import { Fragment } from 'react';

import { useDialogs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { OrganizationId, PersonId } from '../../domain/ids.js';
import { roleNames, texts } from '../../shared/texts.js';
import { MeetingForm } from '../meetings/meeting-form.js';
import { MeetingTable } from '../meetings/meeting-table.js';
import { MemberBoards } from './member-boards.js';

export { MemberForm };

type MemberFormProps = {
  /** Without it, a new one. */
  id?: PersonId | undefined;
  /** The organization of a new one, which it does not ask for then. */
  organization?: OrganizationId;
};

/** A member, shown and edited, with their boards and the meetings of these. */
function MemberForm({ id, organization }: MemberFormProps): ReactElement {
  const { navigate } = useRouter();
  const dialogs = useDialogs();

  return (
    <EntityForm
      entity={domain.entities.person}
      id={id}
      fixed={organization && { organization }}
      title={(person) => person?.name ?? texts.newMember}
      remove={{ onDone: () => navigate('/members') }}
      onCreated={(person) => organization === undefined && navigate(`/members/${person.id}`)}
      onCancel={() => navigate('/members')}
    >
      {(field) => (
        <FormTabs>
          <FormTab name="overview" label={texts.overview}>
            <field.name label={texts.name} />
            <field.email label={texts.email} />
            {organization === undefined && (
              <field.organization
                label={texts.organization}
                show="name"
                renderValue={({ related }) =>
                  related.organization && (
                    <PathLink to={`/organizations/${related.organization.id}`}>{related.organization.name}</PathLink>
                  )}
              />
            )}
            <field.boards
              label={texts.boards}
              show="name"
              renderValue={({ related }) =>
                related.boards?.map((board, index) => (
                  <Fragment key={board.id}>
                    {index > 0 && ', '}
                    <PathLink to={`/boards/${board.id}`}>{board.name}</PathLink>
                  </Fragment>
                ))}
            />
            <field.roles label={texts.roles} labels={roleNames} />
          </FormTab>
          {id && (
            <FormTab name="boards" label={texts.boards} modes={['view']}>
              <MemberBoards person={id} />
            </FormTab>
          )}
          {id && (
            <FormTab name="meetings" label={texts.meetings} modes={['view']}>
              <MeetingTable
                subtitle={texts.memberMeetingsSubtitle}
                where={{ attendee: id }}
                onNew={() =>
                  dialogs.form({
                    title: texts.newMeeting,
                    content: <MeetingForm />,
                    buttons: { confirm: texts.save },
                  })}
              />
            </FormTab>
          )}
        </FormTabs>
      )}
    </EntityForm>
  );
}
