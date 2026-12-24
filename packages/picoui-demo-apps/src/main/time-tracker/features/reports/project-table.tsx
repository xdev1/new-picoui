import { Meter } from 'picoui/react';

import type { Project, TimeEntry } from '../../domain/time.js';
import { amountOf, timeByProject, totalOf } from '../../domain/time.js';
import { durationText, euroText, percentText } from '../../shared/format.js';
import { ProjectName } from '../../shared/project-name.js';

export { ProjectTable };

type ProjectTableProps = {
  entries: readonly TimeEntry[];
  projects: readonly Project[];
};

// The projects with their hours, their part of all and what they bring in, the largest first.
function ProjectTable({ entries, projects }: ProjectTableProps) {
  const total = totalOf(entries);
  const rows = timeByProject(entries, projects).toSorted((one, other) => other.minutes - one.minutes);

  if (rows.length === 0) {
    return <p className="time-tracker__muted">No entries in this time.</p>;
  }

  return (
    <div className="time-tracker__table-scroll">
      <table className="time-tracker__report">
        <thead>
          <tr>
            <th scope="col">Project</th>
            <th scope="col">Client</th>
            <th scope="col">Share</th>
            <th scope="col" className="time-tracker__end">Hours</th>
            <th scope="col" className="time-tracker__end">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ project, minutes }) => (
            <tr key={project.id}>
              <th scope="row">
                <ProjectName project={project} />
              </th>
              <td className="time-tracker__muted">{project.client ?? '–'}</td>
              <td>
                <span className="time-tracker__share-cell">
                  <Meter aria-label={`Share of ${project.name}`} value={minutes} max={total} color={project.color} />
                  <span className="time-tracker__number">{percentText(minutes, total)}</span>
                </span>
              </td>
              <td className="time-tracker__end">{durationText(minutes)}</td>
              <td className="time-tracker__end">
                {project.rate === 0 ? '–' : euroText(amountOf(entries, [project]))}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3}>Total</th>
            <td className="time-tracker__end">{durationText(total)}</td>
            <td className="time-tracker__end">{euroText(amountOf(entries, projects))}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
