import { useState } from 'react';

import { Button, RadioGroup } from 'picoui/react';

import type { TaskFilter } from '../../domain/calendar.js';
import { tasksOf } from '../../domain/calendar.js';
import { calendars, tasks } from '../../infra/calendar-data.js';
import { appIcons } from '../../shared/icons.js';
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

// The module "Tasks": which tasks show on the left, their table beside it.
function TasksPage() {
  const today = Temporal.Now.plainDateISO().toString();
  const [filter, setFilter] = useState<TaskFilter>('open');

  return (
    <div className="organizer__body" data-panes="2">
      <aside className="organizer__side" aria-label="Filter">
        <Button type="button" variant="primary">
          {appIcons.plus}
          New task
        </Button>
        <RadioGroup
          label="Show"
          options={filters}
          value={filter}
          onChange={(value) => setFilter(value as TaskFilter)}
        />
      </aside>
      <main className="organizer__main">
        {/* Another filter is another table: its first page, without a selection. */}
        <TaskTable key={filter} tasks={tasksOf(tasks, filter, today)} calendars={calendars} today={today} />
      </main>
    </div>
  );
}
