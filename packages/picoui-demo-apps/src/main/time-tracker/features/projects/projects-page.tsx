import type { TableColumns } from 'picoui/react';
import {
  Badge,
  DataTable,
  generalAction,
  localSource,
  Meter,
  singleRowAction,
  useDataTableController,
} from 'picoui/react';

import type { Project } from '../../domain/time.js';
import { projects } from '../../infra/sample-data.js';
import { euroText, hoursText } from '../../shared/format.js';
import { iconImages } from '../../shared/icons.js';
import { ProjectName } from '../../shared/project-name.js';

export { ProjectsPage };

const statuses = {
  active: { label: 'Active', tone: 'success' },
  paused: { label: 'Paused', tone: 'warning' },
  done: { label: 'Done', tone: 'neutral' },
} as const;

// No behavior yet.
const doNothing = () => {};

// The hours of a project, with a budget how much of it is used.
function Budget({ name, tracked, budget }: Project) {
  if (budget === undefined) {
    return <span className="time-tracker__muted">{hoursText(tracked)}, no budget</span>;
  }

  const isOver = tracked > budget;
  const text = `${hoursText(tracked)} of ${hoursText(budget)}`;

  return (
    <Meter
      className="time-tracker__budget"
      aria-label={`Hours of ${name}`}
      value={tracked}
      max={budget}
      valueText={isOver ? `${text}, ${hoursText(tracked - budget)} over` : text}
      tone={isOver ? 'danger' : 'info'}
    />
  );
}

const columns: TableColumns<Project> = [
  {
    key: 'name',
    header: 'Project',
    width: 2,
    sortable: true,
    render: (project) => <ProjectName project={project} />,
  },
  {
    key: 'client',
    header: 'Client',
    width: 1.5,
    sortable: true,
    render: ({ client }) => client ?? '–',
  },
  {
    key: 'status',
    header: 'Status',
    sortable: true,
    render: ({ status }) => <Badge tone={statuses[status].tone} appearance="tinted">{statuses[status].label}</Badge>,
  },
  {
    key: 'tracked',
    header: 'Hours',
    width: 2,
    sortable: true,
    render: (project) => <Budget {...project} />,
  },
  {
    key: 'rate',
    header: 'Rate',
    align: 'end',
    sortable: true,
    render: ({ rate }) => (rate === 0 ? 'Not billable' : `${euroText(rate)} / h`),
  },
];

const actions = [
  generalAction('new', doNothing, {
    label: 'New project',
    icon: iconImages.plus,
    variant: 'primary',
  }),
  singleRowAction<Project>('edit', doNothing, {
    icon: iconImages.pencil,
    tip: 'Edit',
  }),
  singleRowAction<Project>('archive', doNothing, {
    icon: iconImages.archive,
    tip: 'Archive',
  }),
];

const source = localSource(projects, { search: ['name', 'client'] });

// The module "Projects": every project with its client, its state, its hours and its rate.
function ProjectsPage() {
  const controller = useDataTableController({
    source,
    columns,
    actions,
    rowKey: 'id',
  });

  return (
    <main className="time-tracker__page">
      <DataTable controller={controller} searchable footer="never" />
    </main>
  );
}
