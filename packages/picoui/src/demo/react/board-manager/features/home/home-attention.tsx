import { useMemo } from 'react';

import { AnchorLink } from '../../../kit/index.js';
import { localDateTime } from '../../domain/index.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { Avatar, Badge, Grid, Group, Paper, Stack, Text } from '../../shared/ui/layout.js';
import { useBoardList } from '../boards/board-data.js';
import { useMeetingList } from '../meetings/meeting-data.js';
import { useMembershipList, usePersonList } from '../members/member-data.js';

export { HomeAttention };

const LIMIT = 5;

// `person`: the name for an avatar with initials.
type Entry = { id: string; label: string; link: EntryLink; person?: string };
type EntryLink =
  | { to: '/boards/$boardId'; params: { boardId: string } }
  | { to: '/meetings/$meetingId'; params: { meetingId: string } }
  | { to: '/members/$personId'; params: { personId: string } };
type Check = { key: 'overdue' | 'noUpcoming' | 'noChair' | 'noOrganization'; entries: Entry[] };

// What needs a look: data that is probably incomplete or overdue, each check with its count and the first entries as
// links.
function HomeAttention() {
  const t = useTranslate();
  const boards = useBoardList();
  const meetings = useMeetingList();
  const people = usePersonList();
  const memberships = useMembershipList();

  const checks = useMemo(() => {
    const now = localDateTime(new Date());
    const hasPlanned = new Set(
      meetings.filter((meeting) => meeting.status === 'Planned' && meeting.start >= now).map((meeting) =>
        meeting.boardId
      ),
    );
    const hasChair = new Set(
      memberships.filter((membership) => membership.role === 'Chair').map((membership) => membership.boardId),
    );
    const boardName = (id: string) => boards.find((board) => board.id === id)?.name ?? '';
    const board = (item: { id: string; name: string }): Entry => ({
      id: item.id,
      label: item.name,
      link: { to: '/boards/$boardId', params: { boardId: item.id } },
    });

    const result: Check[] = [
      {
        key: 'overdue',
        entries: meetings
          .filter((meeting) => meeting.status === 'Planned' && meeting.start < now)
          .sort((a, b) => a.start.localeCompare(b.start))
          .map((meeting): Entry => ({
            id: meeting.id,
            label: `${meeting.title} · ${boardName(meeting.boardId)}`,
            link: { to: '/meetings/$meetingId', params: { meetingId: meeting.id } },
          })),
      },
      { key: 'noUpcoming', entries: boards.filter((item) => !hasPlanned.has(item.id)).map(board) },
      { key: 'noChair', entries: boards.filter((item) => !hasChair.has(item.id)).map(board) },
      {
        key: 'noOrganization',
        entries: people.filter((person) => person.organizationId === '').map((person): Entry => ({
          id: person.id,
          label: person.name,
          link: { to: '/members/$personId', params: { personId: person.id } },
          person: person.name,
        })),
      },
    ];

    return result;
  }, [boards, meetings, people, memberships]);

  return (
    <Grid columns={2}>
      {checks.map(({ key, entries }) => (
        <Paper key={key}>
          <Stack gap="xs">
            <Group justify="between" nowrap align="start">
              <Stack gap="none">
                <Text strong>{t(`home.attention.${key}`)}</Text>
                <Text size="xs" dimmed>{t(`home.attention.${key}Hint`)}</Text>
              </Stack>
              <Badge variant="light" gray={entries.length === 0}>{entries.length}</Badge>
            </Group>
            {entries.length === 0 && <Text size="sm" dimmed>{t('home.attention.allGood')}</Text>}
            {entries.slice(0, LIMIT).map((entry) => (
              <Group key={entry.id} gap="xs" nowrap>
                {entry.person !== undefined && <Avatar name={entry.person} />}
                <AnchorLink {...entry.link} className="board-manager__truncate">{entry.label}</AnchorLink>
              </Group>
            ))}
            {entries.length > LIMIT && (
              <Text size="xs" dimmed>{t('home.attention.more', { count: entries.length - LIMIT })}</Text>
            )}
          </Stack>
        </Paper>
      ))}
    </Grid>
  );
}
