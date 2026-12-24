import { useState } from 'react';

import { Badge, Button, Heading, Tooltip } from 'picoui/react';

import { dayAfter, daysFrom, mondayOf } from '../../domain/time.js';
import { entries, projects } from '../../infra/sample-data.js';
import { rangeText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';
import { WeekTable } from './week-table.js';

export { TimesheetPage };

// The module "Timesheet": a week as a table, a row per project and a column per day.
function TimesheetPage() {
  const today = Temporal.Now.plainDateISO().toString();
  const [monday, setMonday] = useState(mondayOf(today));
  const days = daysFrom(monday, 7);
  const isCurrent = monday === mondayOf(today);

  return (
    <main className="time-tracker__page">
      <div className="time-tracker__toolbar">
        <Button type="button" onClick={() => setMonday(mondayOf(today))}>This week</Button>
        <Tooltip text="Previous week">
          <Button type="button" variant="subtle" onClick={() => setMonday(dayAfter(monday, -7))}>
            {appIcons.previous}
          </Button>
        </Tooltip>
        <Tooltip text="Next week">
          <Button type="button" variant="subtle" onClick={() => setMonday(dayAfter(monday, 7))}>
            {appIcons.next}
          </Button>
        </Tooltip>
        <Heading level={4}>{rangeText(monday, dayAfter(monday, 6))}</Heading>
        {monday < mondayOf(today) ? <Badge tone="success">Approved</Badge> : <Badge>Open</Badge>}
        <span className="time-tracker__toolbar-end">
          <Button type="button" variant="subtle">{appIcons.copy} Copy last week</Button>
          <Button type="button" variant="primary" disabled={!isCurrent}>Submit week</Button>
        </span>
      </div>
      <div className="time-tracker__scroll">
        {/* Another week is another table: its fields start with its times. */}
        <WeekTable
          key={monday}
          days={days}
          today={today}
          entries={entries.filter(({ day }) => days.includes(day))}
          projects={projects.filter(({ status }) => status === 'active')}
        />
        <div>
          <Button type="button" variant="subtle">{appIcons.plus} Add project</Button>
        </div>
      </div>
    </main>
  );
}
