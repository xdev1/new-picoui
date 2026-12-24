import { useState } from 'react';

import type { MenuEntry } from 'picoui/react';
import { Card, MenuButton, SelectField } from 'picoui/react';

import { amountOf, billableMinutesOf, dayAfter, daysFrom, mondayOf, totalOf } from '../../domain/time.js';
import { entries, projects } from '../../infra/sample-data.js';
import { durationText, euroText, percentText, rangeText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';
import { DayChart } from './day-chart.js';
import { ProjectTable } from './project-table.js';

export { ReportsPage };

// The times a report may be about, by the days from this week's Monday on.
const ranges = [
  { value: 'this-week', label: 'This week', from: 0, count: 7 },
  { value: 'last-week', label: 'Last week', from: -7, count: 7 },
  { value: 'four-weeks', label: 'Last four weeks', from: -21, count: 28 },
] as const;

const exports: readonly MenuEntry[] = [{ label: 'PDF' }, { label: 'Excel' }, { label: 'CSV' }];

const projectOptions = projects.map(({ id, name }) => ({ value: id, label: name }));

// The module "Reports": what is reported on, its main numbers, the hours of each day and of each project.
function ReportsPage() {
  const today = Temporal.Now.plainDateISO().toString();
  const [rangeId, setRangeId] = useState<string>('last-week');
  const [projectId, setProjectId] = useState('');
  const range = ranges.find(({ value }) => value === rangeId) ?? ranges[0];
  const days = daysFrom(dayAfter(mondayOf(today), range.from), range.count);

  const shown = entries.filter(({ day, project }) => days.includes(day) && (projectId === '' || project === projectId));
  const total = totalOf(shown);
  const billable = billableMinutesOf(shown);
  const workedDays = new Set(shown.map(({ day }) => day)).size;

  const figures = [
    { label: 'Tracked', value: durationText(total), note: rangeText(days[0]!, days.at(-1)!) },
    { label: 'Billable', value: percentText(billable, total), note: `${durationText(billable)} hours` },
    { label: 'Amount', value: euroText(amountOf(shown, projects)), note: 'Without tax' },
    {
      label: 'Average per day',
      value: durationText(workedDays === 0 ? 0 : Math.round(total / workedDays)),
      note: `${workedDays} days with entries`,
    },
  ];

  return (
    <main className="time-tracker__page">
      <div className="time-tracker__toolbar">
        <SelectField
          className="time-tracker__unlabeled time-tracker__filter"
          label="Time"
          options={ranges}
          value={rangeId}
          required
          onChange={([value = 'last-week']) => setRangeId(value)}
        />
        <SelectField
          className="time-tracker__unlabeled time-tracker__filter"
          label="Project"
          placeholder="All projects"
          options={projectOptions}
          value={projectId}
          onChange={([value = '']) => setProjectId(value)}
        />
        <span className="time-tracker__toolbar-end">
          <MenuButton placement="bottom-end" items={exports}>{appIcons.download} Export</MenuButton>
        </span>
      </div>
      <div className="time-tracker__scroll">
        <ul className="time-tracker__figures">
          {figures.map(({ label, value, note }) => (
            <li key={label}>
              <Card>
                <span className="time-tracker__tile">
                  <span className="time-tracker__muted">{label}</span>
                  <span className="time-tracker__figure-value">{value}</span>
                  <span className="time-tracker__muted">{note}</span>
                </span>
              </Card>
            </li>
          ))}
        </ul>
        <Card heading="Hours per day">
          <DayChart days={days} entries={shown} projects={projects} />
        </Card>
        <Card heading="By project">
          <ProjectTable entries={shown} projects={projects} />
        </Card>
      </div>
    </main>
  );
}
