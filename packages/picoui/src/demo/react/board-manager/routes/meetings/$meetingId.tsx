import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Fragment, useMemo } from 'react';

import { Button } from '../../../kit/form/index.js';
import { AnchorLink, RecordPage, useFormat } from '../../../kit/index.js';
import type { MeetingSummary } from '../../domain/index.js';
import { agendaNumbers } from '../../domain/index.js';
import { numbered } from '../../features/meetings/agenda.js';
import { AgendaTable } from '../../features/meetings/agenda-table.js';
import { DocumentTable } from '../../features/meetings/document-table.js';
import { MinutesBadge, StatusBadge } from '../../features/meetings/meeting-components.js';
import { useAgenda, useBoardMembers, useMeeting } from '../../features/meetings/meeting-data.js';
import { useApproveMinutesFlow, useMarkHeldFlow, useMeetingFlows } from '../../features/meetings/meeting-flows.js';
import { MinutesText } from '../../features/meetings/minutes.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { appIcons } from '../../shared/shared.js';
import { Badge, Group, Paper, Stack, Text, Title } from '../../shared/ui/layout.js';
import { NotFound } from '../../shared/ui/not-found.js';

export const Route = createFileRoute('/meetings/$meetingId')({
  staticData: { crumb: (params) => <MeetingCrumb id={params['meetingId'] ?? ''} /> },
  component: MeetingPage,
});

function MeetingCrumb({ id }: { id: string }) {
  const t = useTranslate();

  return useMeeting(id).meeting?.title ?? t('entities.meeting');
}

// One meeting: its base information ("Overview"; the end is the start plus the duration of the agenda), its agenda
// (with the minutes per item), the minutes as one document, and its documents. The subtitle links to its board.
function MeetingPage() {
  const t = useTranslate();
  const format = useFormat();
  const navigate = useNavigate();
  const { meetingId } = Route.useParams();
  const { meeting, isPending } = useMeeting(meetingId);
  const { entries, sections } = useAgenda(meetingId);
  const flows = useMeetingFlows();
  const approveMinutes = useApproveMinutesFlow();
  const markHeld = useMarkHeldFlow();
  const duration = entries.reduce((sum, entry) => sum + (entry.type === 'item' ? entry.item.duration : 0), 0);
  const items = (record: MeetingSummary) =>
    sections.length === 0
      ? t('meetings.agendaItems', { count: record.items })
      : `${t('meetings.agendaItems', { count: record.items })} ${t('meetings.inSections', { count: sections.length })}`;
  const end = (record: MeetingSummary) => new Date(new Date(record.start).getTime() + duration * 60_000);

  return (
    <RecordPage
      record={meeting}
      isPending={isPending}
      notFound={<NotFound what="meeting" />}
      title={(record) => record.title}
      subtitle={(record) => (
        <>
          <AnchorLink to="/boards/$boardId" params={{ boardId: record.boardId }}>{record.board}</AnchorLink>
          {` · ${format.dateTime(record.start)} · ${record.location} · ${
            t('meetings.durationMin', { count: duration })
          }`}
        </>
      )}
      badges={(record) => (
        <>
          <StatusBadge status={record.status} />
          <MinutesBadge meeting={record} />
        </>
      )}
      actions={(record) => (
        <>
          {record.status === 'Planned' && (
            <Button type="button" size="small" onClick={() => void markHeld(record)}>
              {t('meetings.markHeldTitle')}
            </Button>
          )}
          {record.status === 'Held' && !record.minutesApproved && (
            <Button
              type="button"
              size="small"
              variant="primary"
              onClick={() => void approveMinutes(record)}
            >
              {t('meetings.approveTitle')}
            </Button>
          )}
        </>
      )}
      fields={(record) => [
        [t('meetings.overview.title'), record.title],
        [t('meetings.overview.board'), record.board],
        [
          t('meetings.overview.dateTime'),
          `${format.dateTime(record.start)} – ${format.dateTime(end(record), { timeStyle: 'short' })} (${
            t('meetings.durationMin', { count: duration })
          })`,
        ],
        [t('meetings.overview.location'), record.location],
        [
          t('meetings.overview.status'),
          <Group gap="xs">
            <StatusBadge status={record.status} />
            <MinutesBadge meeting={record} />
          </Group>,
        ],
        [t('meetings.overview.agenda'), items(record)],
        [t('meetings.overview.documents'), String(record.documents)],
      ]}
      onEdit={flows.edit}
      onDelete={async (record) => {
        if (await flows.remove([record])) {
          void navigate({ to: '/meetings' });
        }
      }}
      tabs={[
        { key: 'agenda', label: t('meetings.tabs.agenda'), render: (record) => <AgendaTable meeting={record} /> },
        {
          key: 'minutes',
          label: t('meetings.tabs.minutes'),
          icon: appIcons.minutes,
          render: (record) => <MinutesView meeting={record} />,
        },
        {
          key: 'documents',
          label: t('meetings.tabs.documents'),
          render: (record) => <DocumentTable meeting={record} />,
        },
      ]}
    />
  );
}

// The minutes as one document: every item with its minutes and decision, in the order of the agenda; the sections as
// headings, their items indented, and "Other" for the items without a section.
function MinutesView({ meeting }: { meeting: MeetingSummary }) {
  const t = useTranslate();
  const format = useFormat();
  const { entries: agenda } = useAgenda(meeting.id);
  const numbers = useMemo(() => agendaNumbers(agenda), [agenda]);
  const attendees = useBoardMembers(meeting.boardId).map((person) => person.name);

  // Without minutes (planned, cancelled), the note is in the same frame as the minutes.
  if (meeting.status !== 'Held') {
    return (
      <Paper narrow>
        <Text dimmed size="sm">
          {meeting.status === 'Cancelled' ? t('meetings.minutesView.cancelled') : t('meetings.minutesView.planned')}
        </Text>
      </Paper>
    );
  }

  return (
    <Paper narrow>
      <Stack gap="md">
        <Stack gap="none">
          <Title order={3}>{t('meetings.minutesView.title', { title: meeting.title })}</Title>
          <Text size="sm" dimmed>{meeting.board} · {format.dateTime(meeting.start)} · {meeting.location}</Text>
          <Text size="sm" dimmed>{t('meetings.minutesView.members', { names: attendees.join(', ') })}</Text>
          <Group>
            <Badge variant={meeting.minutesApproved ? 'filled' : 'outline'}>
              {meeting.minutesApproved ? t('meetings.minutesView.approved') : t('meetings.minutesView.draft')}
            </Badge>
          </Group>
        </Stack>
        <Stack gap="md">
          {agenda.map((entry, index) => {
            if (entry.type === 'section') {
              return (
                <Title key={entry.section.id} order={4}>
                  {numbered(numbers.get(entry.section.id) ?? '', entry.section.title)}
                </Title>
              );
            }

            const { item } = entry;
            const previous = agenda[index - 1];
            // The first item of "Other" (with sections only: `numbers` has the key `''`) starts its heading.
            const other = item.sectionId === '' && numbers.has('')
              && !(previous?.type === 'item' && previous.item.sectionId === '');

            return (
              <Fragment key={item.id}>
                {other && (
                  <Title order={4}>
                    {numbered(numbers.get('') ?? '', t('meetings.agenda.other'))}
                  </Title>
                )}
                <Stack gap="none" indent={numbers.has('') || item.sectionId !== ''}>
                  <Text strong size="sm">{numbered(numbers.get(item.id) ?? '', item.title)}</Text>
                  <MinutesText minutes={item.minutes} empty={t('meetings.minutesView.none')} />
                  {item.decision !== '' && (
                    <Text size="sm" italic>{t('meetings.agenda.decision', { decision: item.decision })}</Text>
                  )}
                </Stack>
              </Fragment>
            );
          })}
        </Stack>
      </Stack>
    </Paper>
  );
}
