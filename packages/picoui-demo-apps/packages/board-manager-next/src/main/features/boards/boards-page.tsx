import { EntityTable, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';

import { board } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { BoardsPage };

/** All boards and committees, by their names. */
function BoardsPage(): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityTable
      entity={board}
      title={t('boards')}
      subtitle={t('boardsSubtitle')}
      name="boards"
      sort="name"
      columns={{
        name: t('name'),
        description: { label: t('description'), hidden: true },
        chair: t('chair'),
        members: t('members'),
        meetings: t('meetings'),
        nextMeeting: t('nextMeeting'),
      }}
      onOpen={({ id }) => navigateTo(board, id)}
      onNew={() => navigateTo(board, 'new')}
      removable
    />
  );
}
