import { Meter } from 'picoui/react';

import type { Project, TimeEntry } from '../../domain/time.js';
import { daysFrom, mondayOf, timeByProject, totalOf } from '../../domain/time.js';
import { durationText, weekdayText } from '../../shared/format.js';
import { ProjectName } from '../../shared/project-name.js';

export { TodayPane };

type TodayPaneProps = {
  /** Today's date (`2026-12-23`). */
  today: string;
  entries: readonly TimeEntry[];
  projects: readonly Project[];
};

// What a day and a week should have, in minutes.
const DAY_TARGET = 8 * 60;
const WEEK_TARGET = 5 * DAY_TARGET;

// How far today and the week are, and what the week went into.
function TodayPane({ today, entries, projects }: TodayPaneProps) {
  const days = daysFrom(mondayOf(today), 7).map((day) => ({
    day,
    minutes: totalOf(entries.filter((entry) => entry.day === day)),
  }));
  const minutesToday = days.find(({ day }) => day === today)?.minutes ?? 0;
  const ofWeek = entries.filter(({ day }) => day >= mondayOf(today));
  const minutesOfWeek = totalOf(ofWeek);

  return (
    <aside className="time-tracker__side" aria-label="Summary">
      <section className="time-tracker__section">
        <h2 className="time-tracker__caption">Today</h2>
        <p className="time-tracker__figure">
          <span className="time-tracker__figure-value">{durationText(minutesToday)}</span>
          <span className="time-tracker__muted">of {durationText(DAY_TARGET)}</span>
        </p>
        <Meter
          aria-label="Today"
          value={minutesToday}
          max={DAY_TARGET}
        />
      </section>
      <section className="time-tracker__section">
        <h2 className="time-tracker__caption">This week</h2>
        <p className="time-tracker__figure">
          <span className="time-tracker__figure-value">{durationText(minutesOfWeek)}</span>
          <span className="time-tracker__muted">of {durationText(WEEK_TARGET)}</span>
        </p>
        <ul className="time-tracker__rows">
          {days.map(({ day, minutes }) => (
            <li key={day} className="time-tracker__week-day" data-today={day === today}>
              <span>{weekdayText(day)}</span>
              <Meter aria-label={weekdayText(day)} value={minutes} max={DAY_TARGET} />
              <span className="time-tracker__number">{minutes === 0 ? '–' : durationText(minutes)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="time-tracker__section">
        <h2 className="time-tracker__caption">Projects this week</h2>
        <ul className="time-tracker__rows">
          {timeByProject(ofWeek, projects).map(({ project, minutes }) => (
            <li key={project.id} className="time-tracker__share">
              <span className="time-tracker__share-text">
                <ProjectName project={project} />
                <span className="time-tracker__number">{durationText(minutes)}</span>
              </span>
              <Meter
                aria-label={`Share of ${project.name}`}
                value={minutes}
                max={minutesOfWeek}
                color={project.color}
              />
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
