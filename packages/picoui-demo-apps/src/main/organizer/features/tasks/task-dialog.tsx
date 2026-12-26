import { useState } from 'react';

import { Button, DateField, Dialog, FormLayout, NumberField, SelectField, TextField, useDialogs } from 'picoui/react';

import { useCalendarSource } from '../../app/sources.js';
import type { Calendar, Task } from '../../domain/calendar.js';
import { useCalendarChange } from '../calendar/use-calendar.js';

export { TaskDialog };

const priorityOptions: readonly { value: Task['priority']; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
];

type TaskDialogProps = {
  /** What the dialog starts with. */
  task: Task;
  /** A task that is not kept yet: nothing to delete. */
  isNew: boolean;
  calendars: readonly Calendar[];
  /** The dialog is done: the task was saved, deleted, or given up. */
  onClose: () => void;
};

// A task to create or to change. Mounted for one task: its state starts with it.
function TaskDialog({ task, isNew, calendars, onClose }: TaskDialogProps) {
  const source = useCalendarSource();
  const dialogs = useDialogs();
  const change = useCalendarChange();
  const [title, setTitle] = useState(task.title);
  const [calendar, setCalendar] = useState(task.calendar);
  const [priority, setPriority] = useState(task.priority);
  const [due, setDue] = useState(task.due ?? '');
  const [progress, setProgress] = useState<number | null>(task.progress);
  // After the first try to save, the fields say what is wrong with them.
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  const progressValid = progress !== null && Number.isInteger(progress) && progress >= 0 && progress <= 100;

  const save = async () => {
    setChecked(true);

    if (title.trim() === '' || !progressValid || busy) {
      return;
    }

    setBusy(true);

    const saved = await change(
      () =>
        source.saveTask({
          id: task.id,
          title: title.trim(),
          calendar,
          priority,
          progress,
          ...(due === '' ? {} : { due }),
        }),
      isNew ? 'Task created' : 'Task saved',
    );

    setBusy(false);

    if (saved) {
      onClose();
    }
  };

  const remove = async () => {
    const answer = await dialogs.confirm({
      critical: true,
      title: 'Delete task',
      content: `Delete the task "${task.title}"?`,
      buttons: { confirm: 'Delete' },
    });

    if (!answer.canceled && await change(() => source.removeTask(task), 'Task deleted')) {
      onClose();
    }
  };

  return (
    <Dialog
      open
      heading={isNew ? 'New task' : 'Edit task'}
      onToggle={(shown) => !shown && onClose()}
      footer={
        <>
          {!isNew && <Button type="button" variant="link" danger onClick={() => void remove()}>Delete</Button>}
          <Button type="button" onClick={onClose}>Cancel</Button>
          <Button type="button" variant="primary" aria-disabled={busy} onClick={() => void save()}>Save</Button>
        </>
      }
    >
      <FormLayout className="organizer__dialog-form" labels="aside">
        <TextField
          label="Task"
          required
          autoFocus
          value={title}
          error={checked && title.trim() === '' ? 'Enter what is to do.' : ''}
          onChange={setTitle}
        />
        <SelectField
          className="organizer__choice"
          label="Calendar"
          options={calendars.map(({ id, name }) => ({ value: id, label: name }))}
          required
          value={calendar}
          onChange={([chosen = calendar]) => setCalendar(chosen)}
        />
        <SelectField
          className="organizer__choice"
          label="Priority"
          options={priorityOptions}
          required
          value={priority}
          onChange={([chosen = priority]) => setPriority(chosen as Task['priority'])}
        />
        <DateField label="Due" value={due} onChange={setDue} />
        <NumberField
          label="Done"
          description="In percent."
          min={0}
          max={100}
          step={10}
          value={progress}
          error={checked && !progressValid ? 'Enter a whole number from 0 to 100.' : ''}
          onChange={setProgress}
        />
      </FormLayout>
    </Dialog>
  );
}
