import { useEffect, useMemo } from 'react';

import type { TableColumns } from 'picoui/react';
import { Badge, Checkbox, DataTable, localSource, singleRowAction, useDataTableController } from 'picoui/react';

import type { Calendar, Task } from '../../domain/calendar.js';
import { isDone, isDue } from '../../domain/calendar.js';
import { CalendarDot } from '../../shared/calendar-dot.js';
import { dayText } from '../../shared/format.js';
import { iconImages } from '../../shared/icons.js';

export { TaskTable };

type TaskTableProps = {
  tasks: readonly Task[];
  calendars: readonly Calendar[];
  /** Today's date (`2026-12-23`). */
  today: string;
  /** The user checked a task, or took its check away. */
  onDone: (task: Task, done: boolean) => void;
  onEdit: (task: Task) => void;
  onRemove: (task: Task) => void;
};

const priorities = {
  high: { label: 'High', tone: 'danger' },
  normal: { label: 'Normal', tone: 'neutral' },
  low: { label: 'Low', tone: 'neutral' },
} as const;

// The tasks, a row each: checked when done, edited by a double click.
function TaskTable({ tasks, calendars, today, onDone, onEdit, onRemove }: TaskTableProps) {
  const source = useMemo(() => localSource(tasks, { search: ['title'] }), [tasks]);

  const columns: TableColumns<Task> = [
    {
      key: 'title',
      header: 'Task',
      width: 3,
      sortable: true,
      render: (task) => <Checkbox label={task.title} checked={isDone(task)} onChange={(done) => onDone(task, done)} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: ({ priority }) => (
        <Badge tone={priorities[priority].tone} appearance="dot">{priorities[priority].label}</Badge>
      ),
    },
    {
      key: 'due',
      header: 'Due',
      sortable: true,
      render: (task) =>
        task.due === undefined
          ? '–'
          : (
            <span data-overdue={isDue(task, today) && task.due < today ? '' : undefined} className="organizer__due">
              {dayText(task.due)}
            </span>
          ),
    },
    {
      key: 'progress',
      header: 'Done',
      align: 'end',
      sortable: true,
      render: (task) => `${task.progress} %`,
    },
    {
      key: 'calendar',
      header: 'Calendar',
      render: (task) => {
        const calendar = calendars.find(({ id }) => id === task.calendar);

        return calendar === undefined ? '–' : (
          <span className="organizer__named">
            <CalendarDot color={calendar.color} />
            {calendar.name}
          </span>
        );
      },
    },
  ];

  const actions = [
    singleRowAction('edit', onEdit, { icon: iconImages.pencil, tip: 'Edit', default: true }),
    singleRowAction('delete', onRemove, { icon: iconImages.trash, tip: 'Delete', danger: true }),
  ];

  const controller = useDataTableController({ source, columns, actions, rowKey: 'id' });

  // The table asks a new source only with its next load: other tasks are loaded at once.
  useEffect(() => controller.reload(), [controller, source]);

  return <DataTable controller={controller} searchable footer="never" />;
}
