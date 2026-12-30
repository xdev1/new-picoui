import type { RecordTabProps } from 'app-kit';
import { EntityForm, EntityTable, FormTab, FormTabs, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { useDialogs } from 'picoui/react';

import { board, membership, person } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { MeetingForm } from '../meetings/meeting-form.js';
import { MeetingTable } from '../meetings/meeting-table.js';
import { MembershipForm } from './membership-form.js';

export { MemberForm };

type MemberProps = RecordTabProps<typeof person>;

type MemberFormProps = Partial<MemberProps> & {
  /** The organization of a new one, which it does not ask for then. */
  organization?: string;
};

/** A member, shown and edited, with their boards and the meetings of these; without a record, a new one. */
function MemberForm({ record, organization }: MemberFormProps): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityForm
      entity={person}
      id={record?.id}
      fixed={organization === undefined ? undefined : { organization }}
      title={(each) => each?.name ?? t('newMember')}
      remove={{ onDone: () => navigateTo(person) }}
      onCreated={({ id }) => navigateTo(person, id)}
      onCancel={() => navigateTo(person)}
    >
      {(field) => (
        <FormTabs>
          <FormTab name="overview" label={t('overview')}>
            <field.name label={t('name')} />
            <field.email label={t('email')} />
            <field.organization label={t('organization')} />
            <field.boards label={t('boards')} />
            <field.roles label={t('roles')} />
          </FormTab>
          {record && (
            <FormTab name="boards" label={t('boards')} modes={['view']}>
              <MemberBoards record={record} />
            </FormTab>
          )}
          {record && (
            <FormTab name="meetings" label={t('meetings')} modes={['view']}>
              <MemberMeetings record={record} />
            </FormTab>
          )}
        </FormTabs>
      )}
    </EntityForm>
  );
}

function MemberBoards({ record }: MemberProps) {
  const t = useText();
  const navigateTo = useNavigateTo();
  const dialogs = useDialogs();

  return (
    <EntityTable
      entity={membership}
      title={t('boards')}
      subtitle={t('personBoardsSubtitle')}
      where={{ person: record.id }}
      sort="role"
      columns={{
        board: t('board'),
        role: t('role'),
        since: t('since'),
      }}
      onNew={() =>
        dialogs.form({
          title: t('addBoard'),
          content: <MembershipForm fixed={{ person: record.id }} />,
          buttons: { confirm: t('add') },
        })}
      onOpen={(each) => navigateTo(board, each.board)}
      onEdit={({ id }) =>
        dialogs.form({
          title: t('editMembership'),
          content: <MembershipForm id={id} />,
          buttons: { confirm: t('save') },
        })}
      removable
    />
  );
}

function MemberMeetings({ record }: MemberProps) {
  const t = useText();
  const dialogs = useDialogs();

  return (
    <MeetingTable
      subtitle={t('personMeetingsSubtitle', { title: record.name })}
      where={{ attendee: record.id }}
      onNew={() =>
        dialogs.form({
          title: t('newMeeting'),
          content: <MeetingForm />,
          buttons: { confirm: t('save') },
        })}
    />
  );
}
