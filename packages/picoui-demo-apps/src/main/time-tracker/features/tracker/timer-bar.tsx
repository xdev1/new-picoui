import { Button, SelectField, TextField, Tooltip } from 'picoui/react';

import type { Project } from '../../domain/time.js';
import { appIcons } from '../../shared/icons.js';

export { TimerBar };

type TimerBarProps = {
  projects: readonly Project[];
};

// What is worked on right now: its text, its project, whether it is billable, the time so far. The time stands still.
function TimerBar({ projects }: TimerBarProps) {
  const options = projects
    .filter(({ status }) => status === 'active')
    .map(({ id, name, client }) => ({
      value: id,
      label: name,
      ...(client === undefined ? {} : { description: client }),
    }));

  return (
    <section className="time-tracker__timer" aria-label="Timer">
      <TextField
        className="time-tracker__unlabeled time-tracker__timer-text"
        label="What are you working on?"
        placeholder="What are you working on?"
        defaultValue="Offline mode: sync after a lost connection"
      />
      <SelectField
        className="time-tracker__unlabeled time-tracker__timer-project"
        label="Project"
        options={options}
        value="app"
        required
      />
      <Tooltip text="Billable">
        <Button type="button" variant="subtle" className="time-tracker__toggle" aria-pressed>
          {appIcons.billable}
        </Button>
      </Tooltip>
      <span className="time-tracker__timer-time" role="timer" aria-label="Time so far">0:42:17</span>
      <Button type="button" variant="primary">{appIcons.stop} Stop</Button>
    </section>
  );
}
