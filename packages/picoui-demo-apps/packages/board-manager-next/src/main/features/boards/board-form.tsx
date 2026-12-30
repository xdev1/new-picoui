import type { RecordTabProps } from 'app-kit';
import { EntityForm, EntityList, FormTab, FormTabs, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { board, meeting, membership, person } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { meetingList } from '../meetings/meeting-list.js';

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

  return (
    <EntityList
      entity={meeting}
      title={t('meetings')}
      subtitle={t('boardMeetingsSubtitle')}
      where={{ board: record.id }}
      fixed={{ board: record.id }}
      {...meetingList}
      columns={meetingList.columns.filter((each) => each !== 'board')}
    />
  );
}

function BoardMembers({ record }: BoardProps) {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityList
      entity={membership}
      title={t('members')}
      where={{ board: record.id }}
      fixed={{ board: record.id }}
      columns={['person', 'organization', 'email', 'role', 'since']}
      hidden={['email']}
      sort="role"
      open={(each) => navigateTo(person, each.person)}
    />
  );
}
