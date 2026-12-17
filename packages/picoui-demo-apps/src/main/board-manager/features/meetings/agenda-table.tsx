import { useMemo } from 'react';

import type { RowGroup, RowMove, RowSource, TableColumns } from '../../../kit/table/index.js';
import {
  DataTable,
  generalAction,
  singleRowAction,
  useQuerySource,
  useTableActions,
} from '../../../kit/table/index.js';
import type { Meeting } from '../../domain/index.js';
import { agendaNumbers, agendaOf } from '../../domain/index.js';
import { useTranslate } from '../../shared/lib/i18n/index.js';
import { ICON_IMAGES } from '../../shared/shared.js';
import { Stack, Text } from '../../shared/ui/layout.js';
import type { AgendaRow } from './agenda.js';
import { agendaPage, numbered } from './agenda.js';
import {
  useAddAgendaItemFlow,
  useDeleteAgendaItemsFlow,
  useEditAgendaItemFlow,
  useManageSectionsFlow,
  useRecordMinutesFlow,
} from './agenda-flows.js';
import { useAgenda, useMeetingService } from './meeting-data.js';
import { MinutesText } from './minutes.js';

export { AgendaTable };

function AgendaDetail({ row }: { row: AgendaRow }) {
  const t = useTranslate();

  return (
    <Stack gap="xs">
      {row.description !== '' && <Text size="sm" dimmed>{row.description}</Text>}
      {row.minutes !== '' && <MinutesText minutes={row.minutes} empty="" />}
      {row.decision !== '' && <Text size="sm" strong>{t('meetings.agenda.decision', { decision: row.decision })}</Text>}
      {row.minutes === '' && row.decision === '' && <Text size="sm" dimmed>{t('meetings.agenda.noMinutesYet')}</Text>}
    </Stack>
  );
}

function useColumns(): TableColumns<AgendaRow> {
  const t = useTranslate();

  return [
    { key: 'number', header: '#', width: 0.5, align: 'end' },
    { key: 'title', header: t('meetings.agenda.columns.item'), width: 4, wrap: true },
    { key: 'presenter', width: 2 },
    {
      key: 'duration',
      width: 1,
      align: 'end',
      render: (row) => t('meetings.durationMin', { count: row.duration }),
    },
    {
      key: 'recorded',
      header: t('meetings.agenda.columns.minutes'),
      width: 1,
      align: 'center',
      render: (row) => t(row.recorded ? 'common.yes' : 'common.no'),
    },
  ];
}

function useSource(meetingId: string): RowSource<AgendaRow> {
  const service = useMeetingService();

  return useQuerySource<AgendaRow>(
    (query) => ['meetings', 'agenda', meetingId, 'rows', query.search],
    async (query, signal) => {
      const [{ items, sections }, people] = await Promise.all([
        service.agenda(meetingId, signal),
        service.people(signal),
      ]);

      return agendaPage(agendaOf({ agendaItems: items, agendaSections: sections }, meetingId), people, query.search);
    },
    ['meetings'],
  );
}

function AgendaTable({ meeting }: { meeting: Meeting }) {
  const t = useTranslate();
  const columns = useColumns();
  const { deleteAction, editAction, newAction } = useTableActions();
  const addItem = useAddAgendaItemFlow(meeting);
  const manageSections = useManageSectionsFlow(meeting);
  const recordMinutes = useRecordMinutesFlow();
  const editItem = useEditAgendaItemFlow(meeting);
  const deleteItems = useDeleteAgendaItemsFlow();
  const service = useMeetingService();
  const source = useSource(meeting.id);
  const { entries, sections } = useAgenda(meeting.id);
  const numbers = useMemo(() => agendaNumbers(entries), [entries]);
  const grouped = sections.length > 0;

  // The positions (and the numbers) change with a move: saved, and the table follows the data.
  const reorder = async ({ row, group, after, before }: RowMove<AgendaRow>) => {
    await service.moveItem({ meetingId: meeting.id, itemId: row.id, group, after, before });
  };

  // The header of a section: its number and name, and the duration of its items.
  // The items without a section are the table's blank group (`''`): "Other", always the last one.
  const renderGroup = (group: RowGroup<AgendaRow>) => {
    const section = sections.find((candidate) => candidate.id === group.key);
    const duration = entries
      .flatMap((entry) => (entry.type === 'item' && entry.item.sectionId === group.key ? [entry.item] : []))
      .reduce((sum, item) => sum + item.duration, 0);

    return (
      <>
        <span>{numbered(numbers.get(group.key) ?? '', section?.title ?? t('meetings.agenda.other'))}</span>
        <Text span size="xs" dimmed>{t('meetings.durationMin', { count: duration })}</Text>
      </>
    );
  };

  return (
    <DataTable
      labels="meetings.agenda.columns"
      // A new table when the first section comes or the last one goes: no group state is carried over.
      key={grouped ? 'grouped' : 'flat'}
      title={t('meetings.agenda.title')}
      subtitle={grouped ? t('meetings.agenda.subtitleGrouped') : t('meetings.agenda.subtitle')}
      density="compact"
      layout="table"
      footer="auto"
      searchable
      reloadable
      source={source}
      reorder={reorder}
      groupBy={grouped ? 'sectionId' : undefined}
      renderGroup={grouped ? renderGroup : undefined}
      columns={columns}
      actions={[
        newAction(t('meetings.agenda.addItem'), addItem),
        generalAction('sections', manageSections, { label: t('meetings.sections.manage'), icon: ICON_IMAGES.section }),
        singleRowAction('minutes', recordMinutes, {
          icon: ICON_IMAGES.minutes,
          label: t('meetings.agenda.columns.minutes'),
          show: 'both',
          default: true,
        }),
        editAction(editItem),
        deleteAction(deleteItems),
      ]}
      renderDetail={(row) => <AgendaDetail row={row} />}
      // One page for the whole agenda: with `footer="auto"`, the footer comes only for more than 50 items.
      pageSize={50}
      pageSizeOptions={[50]}
    />
  );
}
