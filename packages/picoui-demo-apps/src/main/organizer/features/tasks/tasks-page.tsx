import { useMemo, useState } from 'react';

import { Alert, Button, RadioGroup, useDialogs } from 'picoui/react';

import { useCalendarSource } from '../../app/sources.js';
import type { Calendar, Task, TaskFilter } from '../../domain/calendar.js';
import { newTask, tasksOf } from '../../domain/calendar.js';
import { appIcons } from '../../shared/icons.js';
import { useCalendarChange, useCalendars, useTaskDone, useTasks } from '../calendar/use-calendar.js';
import { TaskDialog } from './task-dialog.js';
import { TaskTable } from './task-table.js';

export { TasksPage };

const filters: readonly { value: TaskFilter; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Next seven days' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
  { value: 'all', label: 'All' },
];

// One list each while nothing is loaded, so what is made of them stays the same.
const noCalendars: readonly Calendar[] = [];
const noTasks: readonly Task[] = [];

// The module "Tasks": which tasks show on the left, their table beside it. Its tasks are the calendars'.
function TasksPage() {
  const source = useCalendarSource();
  const dialogs = useDialogs();
  const change = useCalendarChange();
  const markDone = useTaskDone();
  const today = Temporal.Now.plainDateISO().toString();
  const { data: calendars = noCalendars, error: calendarsError } = useCalendars();
  const { data: tasks = noTasks, error: tasksError } = useTasks();
  const [filter, setFilter] = useState<TaskFilter>('open');
  // A task that is edited; the key makes each one a dialog of its own.
  const [edited, setEdited] = useState<{ key: number; task: Task; isNew: boolean }>();
  const [firstCalendar] = calendars;
  // The same list while nothing of it changed: the table loads its rows again for another one.
  const shown = useMemo(() => tasksOf(tasks, filter, today), [tasks, filter, today]);
  const error = calendarsError ?? tasksError;

  const remove = async (task: Task) => {
    const answer = await dialogs.confirm({
      critical: true,
      title: 'Delete task',
      content: `Delete the task "${task.title}"?`,
      buttons: { confirm: 'Delete' },
    });

    if (!answer.canceled) {
      void change(() => source.removeTask(task), 'Task deleted');
    }
  };

  return (
    <div className="organizer__body" data-panes="2">
      <aside className="organizer__side" aria-label="Filter">
        <Button
          type="button"
          variant="primary"
          disabled={firstCalendar === undefined}
          onClick={() =>
            firstCalendar !== undefined
            && setEdited({ key: Date.now(), task: newTask(firstCalendar.id), isNew: true })}
        >
          {appIcons.plus}
          New task
        </Button>
        {error !== null && <Alert tone="danger">{error.message}</Alert>}
        <RadioGroup
          label="Show"
          options={filters}
          value={filter}
          onChange={(value) => setFilter(value as TaskFilter)}
        />
      </aside>
      <main className="organizer__main">
        {/* Another filter is another table: its first page, without a selection. */}
        <TaskTable
          key={filter}
          tasks={shown}
          calendars={calendars}
          today={today}
          onDone={markDone}
          onEdit={(task) => setEdited({ key: Date.now(), task, isNew: false })}
          onRemove={(task) => void remove(task)}
        />
      </main>
      {edited !== undefined && (
        <TaskDialog
          key={edited.key}
          task={edited.task}
          isNew={edited.isNew}
          calendars={calendars}
          onClose={() => setEdited(undefined)}
        />
      )}
    </div>
  );
}
