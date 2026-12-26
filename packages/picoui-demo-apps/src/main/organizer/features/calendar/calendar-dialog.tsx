import { useState } from 'react';

import { Button, Dialog, FormLayout, SelectField, TextField } from 'picoui/react';

import { useCalendarSource } from '../../app/sources.js';
import type { Calendar } from '../../domain/calendar.js';
import { calendarColors } from '../../domain/calendar.js';
import { useCalendarChange } from './use-calendar.js';

export { CalendarDialog };

const colorOptions = Object.entries(calendarColors).map(([label, value]) => ({ value, label }));

type CalendarDialogProps = {
  /** What the dialog starts with. */
  calendar: Calendar;
  /** A calendar that is not kept yet. */
  isNew: boolean;
  onClose: () => void;
};

// A calendar to create or to change: its name and its color. Mounted for one calendar.
function CalendarDialog({ calendar, isNew, onClose }: CalendarDialogProps) {
  const source = useCalendarSource();
  const change = useCalendarChange();
  const [name, setName] = useState(calendar.name);
  const [color, setColor] = useState(calendar.color);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setChecked(true);

    if (name.trim() === '' || busy) {
      return;
    }

    setBusy(true);

    const saved = await change(
      () => source.saveCalendar({ id: calendar.id, name: name.trim(), color }),
      isNew ? 'Calendar created' : 'Calendar saved',
    );

    setBusy(false);

    if (saved) {
      onClose();
    }
  };

  return (
    <Dialog
      open
      heading={isNew ? 'New calendar' : 'Edit calendar'}
      onToggle={(shown) => !shown && onClose()}
      footer={
        <>
          <Button type="button" onClick={onClose}>Cancel</Button>
          <Button type="button" variant="primary" aria-disabled={busy} onClick={() => void save()}>Save</Button>
        </>
      }
    >
      <FormLayout className="organizer__dialog-form" labels="aside">
        <TextField
          label="Name"
          required
          autoFocus
          value={name}
          error={checked && name.trim() === '' ? 'Enter a name.' : ''}
          onChange={setName}
        />
        <SelectField
          className="organizer__choice"
          label="Color"
          options={colorOptions}
          required
          value={color}
          onChange={([chosen = color]) => setColor(chosen)}
        />
      </FormLayout>
    </Dialog>
  );
}
