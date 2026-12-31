import { ListCard, PathLink, useToday } from 'app-kit';
import type { ReactElement } from 'react';

import { Avatar, Column, Columns } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import { dateTimeText, texts } from '../../shared/texts.js';

export { Attention };

const { board, meeting, person } = domain.entities;

/** What needs a look: data that is probably incomplete or overdue. */
function Attention(): ReactElement {
  const { today } = useToday();
  const endOfYesterday = today?.toPlainDateTime().subtract({ nanoseconds: 1 });

  return (
    <Columns>
      <Column spanLarge={6}>
        {endOfYesterday !== undefined && (
          <ListCard
            entity={meeting}
            heading={texts.overdueMeetings}
            help={texts.overdueMeetingsHelp}
            empty={texts.nothingToDo}
            where={{ status: 'planned', start: { max: endOfYesterday } }}
            sort="start"
            include={{ board: ['name'] }}
            title={({ id, title }) => <PathLink to={`/meetings/${id}`}>{title}</PathLink>}
            subtitle={({ related, start }) => `${related.board?.name} · ${start && dateTimeText(start)}`}
          />
        )}
      </Column>
      <Column spanLarge={6}>
        <ListCard
          entity={board}
          heading={texts.boardsWithoutMeeting}
          help={texts.boardsWithoutMeetingHelp}
          empty={texts.nothingToDo}
          where={{ nextMeeting: { empty: true } }}
          sort="name"
          title={({ id, name }) => <PathLink to={`/boards/${id}`}>{name}</PathLink>}
        />
      </Column>
      <Column spanLarge={6}>
        <ListCard
          entity={board}
          heading={texts.boardsWithoutChair}
          help={texts.boardsWithoutChairHelp}
          empty={texts.nothingToDo}
          where={{ chair: { empty: true } }}
          sort="name"
          title={({ id, name }) => <PathLink to={`/boards/${id}`}>{name}</PathLink>}
        />
      </Column>
      <Column spanLarge={6}>
        <ListCard
          entity={person}
          heading={texts.membersWithoutOrganization}
          help={texts.membersWithoutOrganizationHelp}
          empty={texts.nothingToDo}
          where={{ organization: { empty: true } }}
          sort="name"
          start={({ name }) => <Avatar size="small" name={name ?? ''} aria-hidden="true" />}
          title={({ id, name }) => <PathLink to={`/members/${id}`}>{name}</PathLink>}
        />
      </Column>
    </Columns>
  );
}
