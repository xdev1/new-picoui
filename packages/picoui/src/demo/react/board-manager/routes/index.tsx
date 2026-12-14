import type { LinkProps } from '@tanstack/react-router';
import { createFileRoute, Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';

import { Tab, TabPanel, Tabs } from '../../../../main/react/index.js';
import { AnchorLink, useFormat } from '../../kit/index.js';
import type { Meeting } from '../domain/index.js';
import { localDateTime } from '../domain/index.js';
import { useBoardList } from '../features/boards/board-data.js';
import { HomeAttention } from '../features/home/home-attention.js';
import { useMeetingList } from '../features/meetings/meeting-data.js';
import { usePersonList } from '../features/members/member-data.js';
import { useOrganizationList } from '../features/organizations/organization-data.js';
import { useTranslate } from '../shared/lib/i18n/index.js';
import { appIcons } from '../shared/shared.js';
import { Badge, Grid, Group, Paper, Stack, Text, Title } from '../shared/ui/layout.js';

export const Route = createFileRoute('/')({ component: HomePage });

// The start page: the modules (as in the title menu), the next meetings and the minutes that wait for approval. Its
// grids follow the width of the app, not of the window (container queries): the app may be embedded in a narrow place.
function HomePage() {
  const t = useTranslate();
  const [tab, setTab] = useState('overview');
  const boards = useBoardList();
  const meetings = useMeetingList();
  const people = usePersonList();
  const organizations = useOrganizationList();
  const { upcoming, awaiting } = useMemo(() => {
    const now = localDateTime(new Date());

    return {
      upcoming: meetings
        .filter((meeting) => meeting.status === 'Planned' && meeting.start >= now)
        .sort((a, b) => a.start.localeCompare(b.start)),
      awaiting: meetings
        .filter((meeting) => meeting.status === 'Held' && !meeting.minutesApproved)
        .sort((a, b) => b.start.localeCompare(a.start)),
    };
  }, [meetings]);

  return (
    <Stack gap="lg">
      <Stack gap="none">
        <Title order={2}>{t('home.title')}</Title>
        <Text size="sm" dimmed>{t('home.intro')}</Text>
      </Stack>
      <Grid columns={4}>
        <ModuleCard
          to="/boards"
          icon={appIcons.boards}
          title={t('modules.boards')}
          text={t('home.boards', { count: boards.length })}
        />
        <ModuleCard
          to="/meetings"
          icon={appIcons.meetings}
          title={t('modules.meetings')}
          text={t('home.meetings', { planned: upcoming.length, total: meetings.length })}
        />
        <ModuleCard
          to="/members"
          icon={appIcons.members}
          title={t('modules.members')}
          text={t('home.people', { count: people.length })}
        />
        <ModuleCard
          to="/organizations"
          icon={appIcons.organizations}
          title={t('modules.organizations')}
          text={t('home.organizations', { count: organizations.length })}
        />
      </Grid>
      <Tabs value={tab} onChange={setTab}>
        <Tab value="overview">{t('home.tabUpNext')}</Tab>
        <Tab value="attention">{t('home.tabAttention')}</Tab>
        <TabPanel value={tab} className="board-manager__tab-panel">
          {tab === 'overview'
            ? (
              <Grid columns={2}>
                <MeetingList
                  title={t('home.nextMeetings')}
                  meetings={upcoming.slice(0, 6)}
                  empty={t('home.noPlannedMeetings')}
                />
                <MeetingList
                  title={t('home.minutesToApprove')}
                  meetings={awaiting.slice(0, 6)}
                  empty={t('home.allMinutesApproved')}
                />
              </Grid>
            )
            : <HomeAttention />}
        </TabPanel>
      </Tabs>
    </Stack>
  );
}

function ModuleCard(
  { to, icon, title, text }: { to: LinkProps['to']; icon: ReactNode; title: string; text: string },
) {
  return (
    <Link to={to} className="board-manager__card">
      <Group gap="sm" nowrap>
        <span className="board-manager__card-icon">{icon}</span>
        <Stack gap="none">
          <Text strong>{title}</Text>
          <Text size="sm" dimmed>{text}</Text>
        </Stack>
      </Group>
    </Link>
  );
}

function MeetingList(
  { title, meetings, empty }: { title: string; meetings: readonly Meeting[]; empty: string },
) {
  const boards = useBoardList();
  const format = useFormat();
  const today = new Date().setHours(0, 0, 0, 0);

  return (
    <Paper>
      <Stack gap="sm">
        <Group justify="between">
          <Text strong>{title}</Text>
          {meetings.length > 0 && <Badge variant="light" gray>{meetings.length}</Badge>}
        </Group>
        {meetings.length === 0 && <Text size="sm" dimmed>{empty}</Text>}
        {meetings.map((meeting) => {
          const date = new Date(meeting.start);
          const days = Math.round((new Date(date).setHours(0, 0, 0, 0) - today) / 86_400_000);

          return (
            <Group key={meeting.id} gap="sm" nowrap>
              <div className="board-manager-home-date">
                <span className="board-manager-home-date__month">{format.dateTime(date, { month: 'short' })}</span>
                <span className="board-manager-home-date__day">{date.getDate()}</span>
              </div>
              <Stack gap="none" fill>
                <AnchorLink
                  to="/meetings/$meetingId"
                  params={{ meetingId: meeting.id }}
                  className="board-manager__truncate"
                >
                  {meeting.title}
                </AnchorLink>
                <Text size="xs" dimmed truncate>
                  {boards.find((board) => board.id === meeting.boardId)?.name} · {format.dateTime(meeting.start)}
                </Text>
              </Stack>
              <Badge variant="light" gray>
                {format.relativeTime(days, 'day', { numeric: 'auto' })}
              </Badge>
            </Group>
          );
        })}
      </Stack>
    </Paper>
  );
}
