import { EntityForm, FormTab, FormTabs, PathLink, useRouter } from 'app-kit';
import type { ReactElement } from 'react';

import { useDialogs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { BoardId } from '../../domain/ids.js';
import { texts } from '../../shared/texts.js';
import { MeetingForm } from '../meetings/meeting-form.js';
import { MeetingTable } from '../meetings/meeting-table.js';
import { BoardMembers } from './board-members.js';

export { BoardPage };

type BoardPageProps = {
  /** Without it, a new one. */
  id?: BoardId | undefined;
};

/** A board or committee, shown and edited, with its meetings and its members. */
function BoardPage({ id }: BoardPageProps): ReactElement {
  const { navigate } = useRouter();
  const dialogs = useDialogs();

  return (
    <EntityForm
      entity={domain.entities.board}
      id={id}
      title={(board) => board?.name ?? texts.newBoard}
      remove={{
        question: ({ name, meetings }) => texts.deleteBoard(name, meetings),
        onDone: () => navigate('/boards'),
      }}
      onCreated={(board) => navigate(`/boards/${board.id}`)}
      onCancel={() => navigate('/boards')}
    >
      {(field) => (
        <FormTabs>
          <FormTab name="overview" label={texts.overview}>
            <field.name label={texts.name} />
            <field.description label={texts.description} />
            <field.chair
              label={texts.chair}
              show="name"
              renderValue={({ related }) =>
                related.chair && <PathLink to={`/members/${related.chair.id}`}>{related.chair.name}</PathLink>}
            />
            <field.members label={texts.members} />
            <field.meetings label={texts.meetings} />
            <field.nextMeeting label={texts.nextMeeting} />
          </FormTab>
          {id && (
            <FormTab name="meetings" label={texts.meetings} modes={['view']}>
              <MeetingTable
                subtitle={texts.boardMeetingsSubtitle}
                where={{ board: id }}
                onNew={() =>
                  dialogs.form({
                    title: texts.newMeeting,
                    content: <MeetingForm board={id} />,
                    buttons: { confirm: texts.save },
                  })}
              />
            </FormTab>
          )}
          {id && (
            <FormTab name="members" label={texts.members} modes={['view']}>
              <BoardMembers board={id} />
            </FormTab>
          )}
        </FormTabs>
      )}
    </EntityForm>
  );
}
