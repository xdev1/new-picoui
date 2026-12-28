import type { AnyEntity } from 'app-kit';
import { useNavigateTo, useTexts } from 'app-kit/react';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { CardButton, Column, Columns, PageHeader, Stack, Tab, TabPanel, Tabs } from 'picoui/react';

import { board, meeting, organization, person } from '../../domain/entities.js';
import { icons } from '../../shared/icons.js';
import { useText } from '../../shared/texts/use-text.js';
import { Attention } from './attention.js';
import { MeetingCard } from './meeting-card.js';
import { useHomeData } from './use-home-data.js';

export { HomePage };

const MEETING_LIMIT = 6;

/** The start page: a way into each module, the meetings that come next or wait for approval, and what needs a look. */
function HomePage(): ReactElement | null {
  const t = useText();
  const data = useHomeData();
  const [tab, setTab] = useState('next');

  if (data === undefined) {
    return null;
  }

  const { counts } = data;

  return (
    <Stack>
      <PageHeader heading={t('ownHomeTitle')} subheading={t('ownHomeIntro')} />
      <Columns>
        <ModuleCard entity={board} icon={icons.boards} description={t('ownHomeBoards', { count: counts.boards })} />
        <ModuleCard
          entity={meeting}
          icon={icons.meetings}
          description={t('ownHomeMeetings', { planned: counts.planned, total: counts.meetings })}
        />
        <ModuleCard entity={person} icon={icons.members} description={t('ownHomePeople', { count: counts.people })} />
        <ModuleCard
          entity={organization}
          icon={icons.organizations}
          description={t('ownHomeOrganizations', { count: counts.organizations })}
        />
      </Columns>
      <Tabs value={tab} onChange={setTab}>
        <Tab value="next">{t('ownHomeUpNext')}</Tab>
        <Tab value="attention">{t('ownHomeAttention')}</Tab>
        <TabPanel value="next" className="board-manager-next__tab-panel">
          <Columns>
            <MeetingCard
              heading={t('ownHomeNextMeetings')}
              meetings={data.upcoming.slice(0, MEETING_LIMIT)}
              empty={t('ownHomeNoPlanned')}
            />
            <MeetingCard
              heading={t('ownHomeToApprove')}
              meetings={data.toApprove.slice(0, MEETING_LIMIT)}
              empty={t('ownHomeAllApproved')}
            />
          </Columns>
        </TabPanel>
        <TabPanel value="attention" className="board-manager-next__tab-panel">
          <Attention data={data} />
        </TabPanel>
      </Tabs>
    </Stack>
  );
}

type ModuleCardProps = { entity: AnyEntity; icon: string; description: string };

function ModuleCard({ entity, icon, description }: ModuleCardProps) {
  const texts = useTexts();
  const navigateTo = useNavigateTo();

  return (
    <Column spanMedium={6} spanLarge={3}>
      <CardButton
        heading={texts.entity(entity, true)}
        description={description}
        icon={<span className="board-manager-next__icon" style={{ maskImage: icon }} />}
        onClick={() => navigateTo(entity)}
      />
    </Column>
  );
}
