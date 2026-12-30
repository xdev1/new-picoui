import type { RecordTabProps } from 'app-kit';
import { EntityForm, EntityList, FormTab, FormTabs, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { board, meeting, membership, person } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { meetingList } from '../meetings/meeting-list.js';

export { MemberForm };

type MemberProps = RecordTabProps<typeof person>;

/** A member, shown and edited, with their boards and the meetings of these; without a record, a new one. */
function MemberForm({ record }: Partial<MemberProps>): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityForm
      entity={person}
      id={record?.id}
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

  return (
    <EntityList
      entity={membership}
      title={t('boards')}
      subtitle={t('personBoardsSubtitle')}
      where={{ person: record.id }}
      fixed={{ person: record.id }}
      columns={['board', 'role', 'since']}
      sort="role"
      open={(each) => navigateTo(board, each.board)}
    />
  );
}

function MemberMeetings({ record }: MemberProps) {
  const t = useText();

  return (
    <EntityList
      entity={meeting}
      title={t('meetings')}
      subtitle={t('personMeetingsSubtitle', { title: record.name })}
      where={{ attendee: record.id }}
      {...meetingList}
    />
  );
}
