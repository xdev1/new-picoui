import { useNavigateTo, useTexts } from 'app-kit';
import type { AnyEntity } from 'domain-spec';
import type { ReactElement } from 'react';
import { useState } from 'react';
import type { IconType } from 'react-icons';
import { TbBuilding, TbCalendar, TbLayoutBoard, TbUsers } from 'react-icons/tb';

import { CardButton, Column, Columns, PageHeader, Stack, Tab, TabPanel, Tabs } from 'picoui/react';

import { board, meeting, organization, person } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { Attention } from './attention.js';
import { Upcoming } from './upcoming.js';
import { useCounts } from './use-counts.js';

export { HomePage };

/** The start page: a way into each module, the meetings that come next or wait for approval, and what needs a look. */
function HomePage(): ReactElement | null {
  const t = useText();
  const counts = useCounts();
  const [tab, setTab] = useState('next');

  if (counts === undefined) {
    return null;
  }

  return (
    <Stack>
      <PageHeader heading={t('ownHomeTitle')} subheading={t('ownHomeIntro')} />
      <Columns>
        <ModuleCard entity={board} icon={TbLayoutBoard} description={t('ownHomeBoards', { count: counts.boards })} />
        <ModuleCard
          entity={meeting}
          icon={TbCalendar}
          description={t('ownHomeMeetings', { planned: counts.planned, total: counts.meetings })}
        />
        <ModuleCard entity={person} icon={TbUsers} description={t('ownHomePeople', { count: counts.people })} />
        <ModuleCard
          entity={organization}
          icon={TbBuilding}
          description={t('ownHomeOrganizations', { count: counts.organizations })}
        />
      </Columns>
      <Tabs value={tab} onChange={setTab}>
        <Tab value="next">{t('ownHomeUpNext')}</Tab>
        <Tab value="attention">{t('ownHomeAttention')}</Tab>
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

type ModuleCardProps = { entity: AnyEntity; icon: IconType; description: string };

function ModuleCard({ entity, icon: Icon, description }: ModuleCardProps) {
  const texts = useTexts();
  const navigateTo = useNavigateTo();

  return (
    <Column spanMedium={6} spanLarge={3}>
      <CardButton
        heading={texts.entity(entity, true)}
        description={description}
        icon={<Icon size="1.25em" display="block" />}
        onClick={() => navigateTo(entity)}
      />
    </Column>
  );
}
