import { EntityTable, useRouter } from 'app-kit';
import type { ReactElement } from 'react';

import { useDialogs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { PersonId } from '../../domain/ids.js';
import { roleNames, texts } from '../../shared/texts.js';
import { MembershipForm } from './membership-form.js';

export { MemberBoards };

/** The boards a member is on, as what and since when. */
function MemberBoards({ person }: { person: PersonId }): ReactElement {
  const { navigate } = useRouter();
  const dialogs = useDialogs();

  return (
    <EntityTable
      entity={domain.entities.membership}
      title={texts.boards}
      subtitle={texts.memberBoardsSubtitle}
      where={{ person }}
      sort="role"
      columns={{
        'board.name': texts.board,
        role: { label: texts.role, labels: roleNames },
        since: texts.since,
      }}
      onNew={() =>
        dialogs.form({
          title: texts.addBoard,
          content: <MembershipForm fixed={{ person }} />,
          buttons: { confirm: texts.add },
        })}
      onOpen={({ board }) => navigate(`/boards/${board}`)}
      onEdit={({ id }) =>
        dialogs.form({
          title: texts.editMembership,
          content: <MembershipForm id={id} />,
          buttons: { confirm: texts.save },
        })}
      removable
    />
  );
}
