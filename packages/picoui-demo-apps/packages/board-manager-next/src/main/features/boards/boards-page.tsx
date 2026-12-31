import { EntityTable, useRouter, useSavedFilters } from 'app-kit';
import type { ReactElement } from 'react';

import { domain } from '../../domain/domain.js';
import { texts } from '../../shared/texts.js';

export { BoardsPage };

/** All boards and committees, by their names. */
function BoardsPage(): ReactElement {
  const { navigate } = useRouter();
  const savedFilters = useSavedFilters('board-manager-next:boards');

  return (
    <EntityTable
      entity={domain.entities.board}
      title={texts.boards}
      subtitle={texts.boardsSubtitle}
      sort="name"
      columns={{
        name: texts.name,
        description: { label: texts.description, hidden: true },
        'chair.name': texts.chair,
        members: texts.members,
        meetings: texts.meetings,
        nextMeeting: texts.nextMeeting,
      }}
      onOpen={({ id }) => navigate(`/boards/${id}`)}
      onNew={() => navigate('/boards/new')}
      savedFilters={savedFilters}
      removable={{ question: texts.deleteBoards }}
    />
  );
}
