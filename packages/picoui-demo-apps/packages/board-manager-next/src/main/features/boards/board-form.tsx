import type { RecordTabProps } from 'app-kit';
import { EntityForm, EntityTable, FormTab, FormTabs, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { useDialogs } from 'picoui/react';

import { board, membership, person } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { MeetingForm } from '../meetings/meeting-form.js';
import { MeetingTable } from '../meetings/meeting-table.js';
import { MembershipForm } from '../members/membership-form.js';

export { BoardForm };

type BoardProps = RecordTabProps<typeof board>;

/** A board or committee, shown and edited, with its meetings and its members; without a record, a new one. */
function BoardForm({ record }: Partial<BoardProps>): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityForm
      entity={board}
      id={record?.id}
      title={(each) => each?.name ?? t('newBoard')}
      remove={{ onDone: () => navigateTo(board) }}
      onCreated={({ id }) => navigateTo(board, id)}
      onCancel={() => navigateTo(board)}
    >
      {(field) => (
        <FormTabs>
          <FormTab name="overview" label={t('overview')}>
            <field.name label={t('name')} />
            <field.description label={t('description')} />
            <field.chair label={t('chair')} />
            <field.members label={t('members')} />
            <field.meetings label={t('meetings')} />
            <field.nextMeeting label={t('nextMeeting')} />
          </FormTab>
          {record && (
            <FormTab name="meetings" label={t('meetings')} modes={['view']}>
              <BoardMeetings record={record} />
            </FormTab>
          )}
          {record && (
            <FormTab name="members" label={t('members')} modes={['view']}>
              <BoardMembers record={record} />
            </FormTab>
          )}
        </FormTabs>
      )}
    </EntityForm>
  );
}

function BoardMeetings({ record }: BoardProps) {
  const t = useText();
  const dialogs = useDialogs();

  return (
    <MeetingTable
      subtitle={t('boardMeetingsSubtitle')}
      where={{ board: record.id }}
      onNew={() =>
        dialogs.form({
          title: t('newMeeting'),
          content: <MeetingForm board={record.id} />,
          buttons: { confirm: t('save') },
        })}
    />
  );
}

function BoardMembers({ record }: BoardProps) {
  const t = useText();
  const navigateTo = useNavigateTo();
  const dialogs = useDialogs();

  return (
    <EntityTable
      entity={membership}
      title={t('members')}
      where={{ board: record.id }}
      sort="role"
      columns={{
        person: t('person'),
        organization: t('organization'),
        email: { label: t('email'), hidden: true },
        role: t('role'),
        since: t('since'),
      }}
      onNew={() =>
        dialogs.form({
          title: t('addMember'),
          content: <MembershipForm fixed={{ board: record.id }} />,
          buttons: { confirm: t('add') },
        })}
      onOpen={(each) => navigateTo(person, each.person)}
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
