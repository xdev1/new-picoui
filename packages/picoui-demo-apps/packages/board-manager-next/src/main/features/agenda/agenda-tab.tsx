import type { DataProvider, RecordOf } from 'app-kit';
import type { RecordTabProps } from 'app-kit/react';
import { iconImages, useChanges, useDataSource, useRecordFlows, useTexts } from 'app-kit/react';
import type { ReactElement } from 'react';

import type { RowGroup, RowMove, RowPage, TableAction, TableColumns } from 'picoui/react';
import { DataTable, generalAction, multiRowAction, singleRowAction, useDataTableController } from 'picoui/react';

import { moveItem } from '../../domain/actions.js';
import { agendaItem, agendaSection, type meeting } from '../../domain/entities.js';
import { icons } from '../../shared/icons.js';
import { useText } from '../../shared/texts/use-text.js';
import type { AgendaPart } from './agenda.js';
import { agendaOf, numbered } from './agenda.js';
import { useAgendaFlows } from './agenda-flows.js';
import { MinutesText } from './minutes-text.js';
import { useAgenda } from './use-agenda.js';

export { AgendaTab };

type AgendaRow = {
  id: string;
  number: string;
  title: string;
  presenter: string;
  duration: number;
  recorded: boolean;
  /** Its section's id, `''` without one. */
  section: string;
  item: RecordOf<typeof agendaItem>;
};

// The agenda as the table's one page: a search looks in the title, the description, the presenter and the decision,
// and then only the sections with a match show; else the empty ones too.
async function loadAgenda(
  data: DataProvider,
  meeting: string,
  search: string,
  signal: AbortSignal,
): Promise<RowPage<AgendaRow>> {
  const [sections, items] = await Promise.all([
    data.find(agendaSection, { where: { meeting } }, signal),
    data.find(agendaItem, { where: { meeting } }, signal),
  ]);
  const needle = search.trim().toLowerCase();

  const parts = agendaOf(sections.records, items.records).map(({ key, items: numberedItems }) => ({
    key,
    total: numberedItems.length,
    rows: numberedItems.map(({ number, item }): AgendaRow => ({
      id: item.id,
      number,
      title: item.title,
      presenter: item.refs['presenter']?.[0]?.title ?? '',
      duration: item.duration,
      recorded: item.minutes !== undefined || item.decision !== undefined,
      section: key,
      item,
    })).filter(({ title, presenter, item: { description = '', decision = '' } }) =>
      [title, presenter, description, decision].some((text) => text.toLowerCase().includes(needle))
    ),
  }));
  const rows = parts.flatMap((part) => part.rows);

  return {
    rows,
    total: rows.length,
    groups: parts.filter((part) => needle === '' || part.rows.length > 0).map(({ key, total }) => ({ key, total })),
  };
}

/** A meeting's agenda: its items, numbered, in their sections, moved by dragging, with their minutes. */
function AgendaTab({ record }: RecordTabProps<typeof meeting>): ReactElement | null {
  const agenda = useAgenda(record.id);

  if (agenda === undefined) {
    return null;
  }

  const grouped = agenda.some((part) => part.title !== undefined);

  // A new table when the first section comes or the last one goes.
  return <AgendaTable key={grouped ? 'grouped' : 'flat'} record={record} agenda={agenda} grouped={grouped} />;
}

type AgendaTableProps = RecordTabProps<typeof meeting> & { agenda: readonly AgendaPart[]; grouped: boolean };

function AgendaTable({ record, agenda, grouped }: AgendaTableProps) {
  const t = useText();
  const texts = useTexts();
  const flows = useAgendaFlows(record, agenda);
  const recordFlows = useRecordFlows();
  const changes = useChanges();

  const source = useDataSource<AgendaRow>(
    ['agenda', record.id],
    (data, query, signal) => loadAgenda(data, record.id, query.search, signal),
    [agendaSection, agendaItem],
  );

  const columns: TableColumns<AgendaRow> = [
    { key: 'number', header: '#', width: 0.5, align: 'end' },
    { key: 'title', header: t('ownAgendaItem'), width: 4, wrap: true },
    { key: 'presenter', header: t('ownAgendaPresenter'), width: 2 },
    {
      key: 'duration',
      header: t('ownAgendaDuration'),
      align: 'end',
      render: (row) => t('ownMinutes', { count: row.duration }),
    },
    {
      key: 'recorded',
      header: t('ownAgendaMinutes'),
      align: 'center',
      render: (row) => texts.kit(row.recorded ? 'yes' : 'no'),
    },
  ];

  const actions: readonly TableAction<AgendaRow>[] = [
    generalAction('new', flows.addItem, {
      label: t('ownAgendaAddItem'),
      icon: iconImages.add,
      variant: 'primary',
    }),
    generalAction('sections', flows.manageSections, { label: t('ownSectionsManage'), icon: icons.section }),
    singleRowAction('minutes', (row: AgendaRow) => flows.recordMinutes(row), {
      icon: icons.minutes,
      label: t('ownAgendaMinutes'),
      show: 'both',
      default: true,
    }),
    singleRowAction('edit', (row: AgendaRow) => flows.editItem(row.item), {
      icon: iconImages.edit,
      tip: texts.kit('edit'),
      show: 'both',
    }),
    multiRowAction(
      'delete',
      (rows: readonly AgendaRow[]) => recordFlows.remove(agendaItem, rows.map((row) => row.item)),
      { label: texts.kit('delete'), icon: iconImages.remove, danger: true },
    ),
  ];

  // The table shows the row at its new place meanwhile.
  const reorder = async ({ row, group = '', after, before }: RowMove<AgendaRow>) => {
    await changes.run(moveItem, [row.id], {
      ...(group === '' ? {} : { section: group }),
      ...(after === undefined ? {} : { after: after.id }),
      ...(before === undefined ? {} : { before: before.id }),
    });
  };

  const table = useDataTableController<AgendaRow>({
    source,
    columns,
    actions,
    reorder,
    title: texts.label('meeting', 'agenda'),
    subtitle: t(grouped ? 'ownAgendaSubtitleGrouped' : 'ownAgendaSubtitle'),
    renderDetail: (row) => <AgendaDetail item={row.item} />,
    ...(grouped
      ? {
        groupBy: 'section' as const,
        renderGroup: (group: RowGroup<AgendaRow>) => <PartHeader part={partOf(group)} />,
      }
      : {}),
  });

  const partOf = (group: RowGroup<AgendaRow>) => agenda.find((part) => part.key === group.key);

  return (
    <div className="app-kit__table">
      <DataTable
        controller={table}
        density="compact"
        layout="table"
        footer="auto"
        searchable
        reloadable
        // One page for the whole agenda.
        pageSize={50}
        pageSizeOptions={agendaPageSizes}
      />
    </div>
  );
}

const agendaPageSizes = [50] as const;

// A section's header: its number and name, and how long its items take.
function PartHeader({ part }: { part: AgendaPart | undefined }) {
  const t = useText();

  if (part === undefined) {
    return null;
  }

  const duration = part.items.reduce((sum, { item }) => sum + item.duration, 0);

  return (
    <>
      <span>{numbered(part.number, part.title ?? t('ownAgendaOther'))}</span>{' '}
      <span className="board-manager-next__muted">{t('ownMinutes', { count: duration })}</span>
    </>
  );
}

function AgendaDetail({ item }: { item: RecordOf<typeof agendaItem> }) {
  const t = useText();
  const { description, minutes, decision } = item;

  return (
    <div className="board-manager-next__detail">
      {description !== undefined && <p className="board-manager-next__muted">{description}</p>}
      {minutes !== undefined && <MinutesText minutes={minutes} />}
      {decision !== undefined && (
        <p>
          <strong>{t('ownAgendaDecision', { decision })}</strong>
        </p>
      )}
      {minutes === undefined && decision === undefined && (
        <p className="board-manager-next__muted">{t('ownAgendaNoMinutes')}</p>
      )}
    </div>
  );
}
