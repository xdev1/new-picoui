import { useList, useRouter } from 'app-kit';
import { today } from 'domain-spec';
import type { ReactElement } from 'react';
import type { IconType } from 'react-icons';
import { TbBuilding, TbCalendar, TbLayoutBoard, TbUsers } from 'react-icons/tb';

import { CardButton, Column, Columns, PageHeader, Stack, Tab, TabPanel, Tabs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import { texts } from '../../shared/texts.js';
import { Attention } from './attention.js';
import { Upcoming } from './upcoming.js';

export { HomePage };

const { board, meeting, organization, person } = domain.entities;

// Only the number of the records.
const page = { offset: 0, limit: 1 } as const;

/** The start page: a way into each module, the meetings that come next or wait for approval, and what needs a look. */
function HomePage(): ReactElement | null {
  const boards = useList(board, { page });
  const planned = useList(meeting, { where: { status: 'planned', start: { min: today } }, page });
  const meetings = useList(meeting, { page });
  const people = useList(person, { page });
  const organizations = useList(organization, { page });

  if ([boards, planned, meetings, people, organizations].some(({ isPending }) => isPending)) {
    return null;
  }

  return (
    <Stack>
      <PageHeader heading={texts.overview} subheading={texts.homeSubtitle} />
      <Columns>
        <ModuleCard path="/boards" label={texts.boards} icon={TbLayoutBoard} count={texts.boardCount(boards.total)} />
        <ModuleCard
          path="/meetings"
          label={texts.meetings}
          icon={TbCalendar}
          count={texts.meetingCount(planned.total, meetings.total)}
        />
        <ModuleCard path="/members" label={texts.members} icon={TbUsers} count={texts.personCount(people.total)} />
        <ModuleCard
          path="/organizations"
          label={texts.organizations}
          icon={TbBuilding}
          count={texts.organizationCount(organizations.total)}
        />
      </Columns>
      <Tabs>
        <Tab value="next">{texts.upNext}</Tab>
        <Tab value="attention">{texts.attention}</Tab>
        <TabPanel value="next" className="board-manager-next__tab-panel">
          <Upcoming />
        </TabPanel>
        <TabPanel value="attention" className="board-manager-next__tab-panel">
          <Attention />
        </TabPanel>
      </Tabs>
    </Stack>
  );
}

type ModuleCardProps = { path: string; label: string; icon: IconType; count: string };

function ModuleCard({ path, label, icon: Icon, count }: ModuleCardProps) {
  const { navigate } = useRouter();

  return (
    <Column spanMedium={6} spanLarge={3}>
      <CardButton
        heading={label}
        description={count}
        icon={<Icon size="1.25em" display="block" />}
        onClick={() => navigate(path)}
      />
    </Column>
  );
}
