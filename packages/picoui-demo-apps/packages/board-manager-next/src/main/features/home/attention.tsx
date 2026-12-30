import { ListCard } from 'app-kit';
import type { ReactElement } from 'react';

import { Avatar, Column, Columns } from 'picoui/react';

import { board, meeting, person } from '../../domain/entities.js';

export { Attention };

/** What needs a look: data that is probably incomplete or overdue. */
function Attention(): ReactElement {
  const endOfYesterday = Temporal.Now.plainDateISO().toPlainDateTime().subtract({ nanoseconds: 1 });

  return (
    <Columns>
      <Column spanLarge={6}>
        <ListCard
          entity={meeting}
          textKey="meetingOverdue"
          where={{ status: 'planned', start: { max: endOfYesterday } }}
          sort="start"
          subtitle={['board', 'start']}
        />
      </Column>
      <Column spanLarge={6}>
        <ListCard entity={board} textKey="boardNothingPlanned" where={{ nextMeeting: { empty: true } }} sort="name" />
      </Column>
      <Column spanLarge={6}>
        <ListCard entity={board} textKey="boardNoChair" where={{ chair: { empty: true } }} sort="name" />
      </Column>
      <Column spanLarge={6}>
        <ListCard
          entity={person}
          textKey="personNoOrganization"
          where={{ organization: { empty: true } }}
          sort="name"
          start={(each) => <Avatar size="small" name={each.name} aria-hidden="true" />}
        />
      </Column>
    </Columns>
  );
}
