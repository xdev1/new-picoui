import type { MenuEntry } from 'picoui/react';
import { Badge, Button, MenuButton, Tooltip } from 'picoui/react';

import type { Project, TimeEntry } from '../../domain/time.js';
import { dayAfter, totalOf } from '../../domain/time.js';
import { clockText, dayText, durationText } from '../../shared/format.js';
import { appIcons } from '../../shared/icons.js';
import { ProjectName } from '../../shared/project-name.js';

export { DayCard };

type DayCardProps = {
  /** The day (`2026-12-23`). */
  day: string;
  today: string;
  entries: readonly TimeEntry[];
  projects: readonly Project[];
};

const entryActions: readonly MenuEntry[] = [
  {
    items: [
      { label: 'Edit…' },
      { label: 'Duplicate' },
      { label: 'Split…' },
    ],
  },
  { items: [{ label: 'Delete', danger: true }] },
];

const titleOf = (day: string, today: string) => {
  if (day === today) {
    return 'Today';
  }

  return day === dayAfter(today, -1) ? 'Yesterday' : dayText(day);
};

// The entries of a day, a row each, with the day's total.
function DayCard({ day, today, entries, projects }: DayCardProps) {
  return (
    <section className="time-tracker__day" aria-label={titleOf(day, today)}>
      <header className="time-tracker__day-head">
        <h2 className="time-tracker__title">{titleOf(day, today)}</h2>
        <span className="time-tracker__muted">Total</span>
        <span className="time-tracker__number time-tracker__strong">{durationText(totalOf(entries))}</span>
      </header>
      <ul className="time-tracker__entries">
        {entries.map((entry) => {
          const project = projects.find(({ id }) => id === entry.project);

          return (
            <li key={entry.id} className="time-tracker__entry">
              <span className="time-tracker__entry-text">
                <span className="time-tracker__ellipsis time-tracker__strong">{entry.text}</span>
                {project !== undefined && <ProjectName project={project} withClient />}
              </span>
              <span className="time-tracker__entry-tag">
                {entry.tag !== undefined && <Badge>{entry.tag}</Badge>}
              </span>
              <span className="time-tracker__billable" data-billable={entry.billable}>
                {entry.billable && (
                  <Tooltip text="Billable">
                    <span role="img">{appIcons.billable}</span>
                  </Tooltip>
                )}
              </span>
              <span className="time-tracker__entry-clock time-tracker__muted">
                {clockText(entry.from)} – {clockText(entry.to)}
              </span>
              <span className="time-tracker__number time-tracker__strong">{durationText(entry.to - entry.from)}</span>
              <span className="time-tracker__entry-actions">
                <Tooltip text="Continue">
                  <Button type="button" variant="subtle" size="small">{appIcons.play}</Button>
                </Tooltip>
                <MenuButton
                  variant="subtle"
                  size="small"
                  chevronless
                  placement="bottom-end"
                  aria-label={`Actions for ${entry.text}`}
                  items={entryActions}
                >
                  {appIcons.more}
                </MenuButton>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
