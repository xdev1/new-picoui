import { useState } from 'react';

import {
  Button,
  DateField,
  Dialog,
  FormLayout,
  SelectField,
  Switch,
  TextareaField,
  TextField,
  useDialogs,
} from 'picoui/react';

import { useCalendarSource } from '../../app/sources.js';
import type { AppEvent, Calendar } from '../../domain/calendar.js';
import { useCalendarChange } from './use-calendar.js';

export { EventDialog };

// The times an event of whole days gets first when it is no longer one.
const START_TIME = 'T09:00';
const END_TIME = 'T10:00';

/** A time without its seconds, as the date field has it. */
const minuteOf = (text: string) => (text.includes('T') ? text.slice(0, 16) : text);

/** When an event ends: its `end`, else its one day, or an hour after its start. */
function endOf({ start, end }: AppEvent): string {
  if (end !== undefined) {
    return minuteOf(end);
  }

  return start.includes('T')
    ? Temporal.PlainDateTime.from(minuteOf(start)).add({ hours: 1 }).toString({ smallestUnit: 'minute' })
    : start;
}

type EventDialogProps = {
  /** What the dialog starts with. */
  event: AppEvent;
  /** An event that is not kept yet: nothing to delete. */
  isNew: boolean;
  calendars: readonly Calendar[];
  /** The dialog is done: the event was saved, deleted, or given up. */
  onClose: () => void;
};

// An event to create or to change. Mounted for one event: its state starts with it.
function EventDialog({ event, isNew, calendars, onClose }: EventDialogProps) {
  const source = useCalendarSource();
  const dialogs = useDialogs();
  const change = useCalendarChange();
  const [title, setTitle] = useState(event.title);
  const [calendar, setCalendar] = useState(event.calendar);
  const [allDay, setAllDay] = useState(!event.start.includes('T'));
  const [start, setStart] = useState(minuteOf(event.start));
  const [end, setEnd] = useState(endOf(event));
  const [description, setDescription] = useState(event.description ?? '');
  // After the first try to save, the fields say what is wrong with them.
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  // Texts of one kind are in the order of their times.
  const endError = end !== '' && start !== '' && end < start ? 'The end is before the start.' : '';
  const valid = title.trim() !== '' && start !== '' && end !== '' && endError === '';

  // Both fields with days, or with days and times.
  const switchAllDay = (wholeDays: boolean) => {
    const [startDay, endDay] = [start.slice(0, 10), end.slice(0, 10)];

    setAllDay(wholeDays);
    setStart(wholeDays || startDay === '' ? startDay : startDay + START_TIME);
    setEnd(wholeDays || endDay === '' ? endDay : endDay + END_TIME);
  };

  const save = async () => {
    setChecked(true);

    if (!valid || busy) {
      return;
    }

    setBusy(true);

    const saved = await change(
      () =>
        source.saveEvent({
          id: event.id,
          calendar,
          title: title.trim(),
          start,
          // Whole days that end on their first day are one day: no end.
          ...(allDay && end === start ? {} : { end }),
          ...(description.trim() === '' ? {} : { description: description.trim() }),
        }),
      isNew ? 'Event created' : 'Event saved',
    );

    setBusy(false);

    if (saved) {
      onClose();
    }
  };

  const remove = async () => {
    const answer = await dialogs.confirm({
      critical: true,
      title: 'Delete event',
      content: `Delete the event "${event.title}"?`,
      buttons: { confirm: 'Delete' },
    });

    if (!answer.canceled && await change(() => source.removeEvent(event), 'Event deleted')) {
      onClose();
    }
  };

  return (
    <Dialog
      open
      heading={isNew ? 'New event' : 'Edit event'}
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
          label="Title"
          required
          autoFocus
          value={title}
          error={checked && title.trim() === '' ? 'Enter a title.' : ''}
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
        <Switch label="All day" checked={allDay} onChange={switchAllDay} />
        <DateField
          label="Start"
          required
          selectionMode={allDay ? 'date' : 'dateTime'}
          value={start}
          error={checked && start === '' ? 'Enter the start.' : ''}
          onChange={setStart}
        />
        <DateField
          label="End"
          required
          selectionMode={allDay ? 'date' : 'dateTime'}
          value={end}
          error={checked && end === '' ? 'Enter the end.' : endError}
          onChange={setEnd}
        />
        <TextareaField label="Description" rows={3} maxRows={8} value={description} onChange={setDescription} />
      </FormLayout>
    </Dialog>
  );
}
