import { TextField } from 'picoui/react';

import type { Project, TimeEntry } from '../../domain/time.js';
import { totalOf } from '../../domain/time.js';
import { dateText, durationText, weekdayText } from '../../shared/format.js';
import { ProjectName } from '../../shared/project-name.js';

export { WeekTable };

type WeekTableProps = {
  /** The week's days, from Monday on. */
  days: readonly string[];
  /** Today's date (`2026-12-23`). */
  today: string;
  /** The entries of the week. */
  entries: readonly TimeEntry[];
  projects: readonly Project[];
};

const FIRST_WEEKEND_DAY = 5;

const durationOrDash = (minutes: number) => (minutes === 0 ? '–' : durationText(minutes));

// A week's times: a field per project and day, with the totals of both. The totals are those of the entries.
function WeekTable({ days, today, entries, projects }: WeekTableProps) {
  const cellOf = (day: string, index: number) => ({
    'data-today': day === today ? '' : undefined,
    'data-weekend': index >= FIRST_WEEKEND_DAY ? '' : undefined,
  });

  return (
    <div className="time-tracker__table-frame">
      <table className="time-tracker__week">
        <thead>
          <tr>
            <th scope="col">Project</th>
            {days.map((day, index) => (
              <th key={day} scope="col" {...cellOf(day, index)}>
                {weekdayText(day)}
                <span className="time-tracker__muted">{dateText(day)}</span>
              </th>
            ))}
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => {
            const ofProject = entries.filter((entry) => entry.project === project.id);

            return (
              <tr key={project.id}>
                <th scope="row">
                  <ProjectName project={project} />
                  <span className="time-tracker__muted time-tracker__client">{project.client ?? 'No client'}</span>
                </th>
                {days.map((day, index) => {
                  const minutes = totalOf(ofProject.filter((entry) => entry.day === day));

                  return (
                    <td key={day} {...cellOf(day, index)}>
                      <TextField
                        className="time-tracker__unlabeled time-tracker__time-field"
                        label={`${project.name}, ${weekdayText(day)}`}
                        placeholder="–"
                        defaultValue={minutes === 0 ? '' : durationText(minutes)}
                      />
                    </td>
                  );
                })}
                <td className="time-tracker__strong">{durationOrDash(totalOf(ofProject))}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            {days.map((day, index) => (
              <td key={day} {...cellOf(day, index)}>
                {durationOrDash(totalOf(entries.filter((entry) => entry.day === day)))}
              </td>
            ))}
            <td>{durationOrDash(totalOf(entries))}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
