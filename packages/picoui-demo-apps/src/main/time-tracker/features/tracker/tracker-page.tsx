import { entriesByDay } from '../../domain/time.js';
import { entries, projects } from '../../infra/sample-data.js';
import { DayCard } from './day-card.js';
import { TimerBar } from './timer-bar.js';
import { TodayPane } from './today-pane.js';

export { TrackerPage };

// How many of the last days show.
const DAY_COUNT = 5;

// The module "Tracker": the running timer above the entries of the last days, today and the week beside them.
function TrackerPage() {
  const today = Temporal.Now.plainDateISO().toString();

  return (
    <div className="time-tracker__body">
      <main className="time-tracker__main">
        <TimerBar projects={projects} />
        <div className="time-tracker__scroll">
          {entriesByDay(entries).slice(0, DAY_COUNT).map(({ day, entries }) => (
            <DayCard key={day} day={day} today={today} entries={entries} projects={projects} />
          ))}
        </div>
      </main>
      <TodayPane today={today} entries={entries} projects={projects} />
    </div>
  );
}
