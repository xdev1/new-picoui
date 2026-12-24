import { useMemo } from 'react';

import type { TableColumns } from 'picoui/react';
import { Badge, Checkbox, DataTable, localSource, useDataTableController } from 'picoui/react';

import type { Calendar, Task } from '../../domain/calendar.js';
import { isDue } from '../../domain/calendar.js';
import { CalendarDot } from '../../shared/calendar-dot.js';
import { dayText } from '../../shared/format.js';

export { TaskTable };

type TaskTableProps = {
  tasks: readonly Task[];
  calendars: readonly Calendar[];
  /** Today's date (`2026-12-23`). */
  today: string;
};

const priorities = {
  high: { label: 'High', tone: 'danger' },
  normal: { label: 'Normal', tone: 'neutral' },
  low: { label: 'Low', tone: 'neutral' },
} as const;

// The tasks, a row each. Those of its first render count.
function TaskTable({ tasks, calendars, today }: TaskTableProps) {
  const [source, columns] = useMemo(() => {
    const columns: TableColumns<Task> = [
      {
        key: 'title',
        header: 'Task',
        width: 3,
        sortable: true,
        render: (task) => <Checkbox label={task.title} defaultChecked={task.progress === 100} />,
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

    return [localSource(tasks, { search: ['title'] }), columns];
  }, []);

  const controller = useDataTableController({ source, columns, rowKey: 'id' });

  return <DataTable controller={controller} searchable footer="never" />;
}
