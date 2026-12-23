import type {
  CalendarEvent,
  CheckboxElement,
  DateFieldElement,
  SelectFieldElement,
  TextFieldElement,
} from '../../../../main/index.js';
import { DialogsController } from '../../../../main/index.js';
import { partOf } from '../../../playground/controls.js';
import { colors } from '../data.js';

export { openEditDialog };

// The option of an event without a color of its own.
const ACCENT = 'accent';

// The times an event of whole days gets first when it is no longer one.
const START_TIME = 'T09:00';
const END_TIME = 'T10:00';

const markup = /* html */ `
  <ui-form-layout labels="aside">
    <ui-text-field name="title" label="Title" required autofocus data-part="title"></ui-text-field>
    <ui-checkbox label="All day" data-part="all-day"></ui-checkbox>
    <ui-date-field label="Start" required data-part="start"></ui-date-field>
    <ui-date-field label="End" required data-part="end"></ui-date-field>
    <ui-text-field label="Description" data-part="description"></ui-text-field>
    <ui-select-field label="Color" required data-part="color"></ui-select-field>
  </ui-form-layout>
`;

const isMoment = (text: string) => /T.*(?:Z|[+-]\d{2}:\d{2})$/.test(text);

// A time as the fields have it (`2026-12-23T14:30`): a moment in the calendar's time zone.
const fieldTextOf = (text: string, zone: string) =>
  isMoment(text)
    ? Temporal.Instant.from(text).toZonedDateTimeISO(zone).toPlainDateTime().toString({ smallestUnit: 'minute' })
    : text;

// An event always with an end, as the calendar shows it: a day, or an hour.
const endOf = ({ start, end }: CalendarEvent, zone: string) =>
  end !== undefined
    ? fieldTextOf(end, zone)
    : start.includes('T')
    ? Temporal.PlainDateTime.from(fieldTextOf(start, zone)).add({ hours: 1 }).toString({ smallestUnit: 'minute' })
    : start;

/**
 * A dialog to edit an event: gives the changed one, `null` for one to delete, `undefined` when canceled.
 * `timeZone`: the calendar's, `''` for the browser's.
 */
async function openEditDialog(
  host: HTMLElement,
  event: CalendarEvent,
  timeZone: string,
): Promise<CalendarEvent | null | undefined> {
  const zone = timeZone === '' ? Temporal.Now.timeZoneId() : timeZone;
  const content = document.createElement('div');

  content.innerHTML = markup;

  const title = partOf<TextFieldElement>(content, 'title');
  const allDay = partOf<CheckboxElement>(content, 'all-day');
  const start = partOf<DateFieldElement>(content, 'start');
  const end = partOf<DateFieldElement>(content, 'end');
  const description = partOf<TextFieldElement>(content, 'description');
  const color = partOf<SelectFieldElement>(content, 'color');

  // Both fields with days, or with days and times.
  const setTimes = (startText: string, endText: string) => {
    for (const field of [start, end]) {
      field.selectionMode = allDay.checked ? 'date' : 'dateTime';
    }

    start.value = startText;
    end.value = endText;
  };

  // The texts of one kind are in the order of their times.
  const check = () => end.setCustomValidity(end.value < start.value ? 'The end is before the start.' : '');

  title.value = event.title;
  allDay.checked = !event.start.includes('T');
  setTimes(fieldTextOf(event.start, zone), endOf(event, zone));
  description.value = event.description ?? '';

  color.options = [
    { value: ACCENT, label: 'Accent' },
    ...Object.entries(colors).map(([name, value]) => ({ value, label: name[0]!.toUpperCase() + name.slice(1) })),
  ];

  color.value = event.color ?? ACCENT;

  allDay.addEventListener('change', () => {
    const [startDay, endDay] = [start.value.slice(0, 10), end.value.slice(0, 10)];

    setTimes(
      allDay.checked || startDay === '' ? startDay : startDay + START_TIME,
      allDay.checked || endDay === '' ? endDay : endDay + END_TIME,
    );
    check();
  });

  start.addEventListener('change', check);
  end.addEventListener('change', check);

  const answer = await new DialogsController(host).form({
    title: 'Edit event',
    content,
    buttons: {
      confirm: 'Save',
      delete: { text: 'Delete', variant: 'danger', validate: false },
    },
  });

  if (answer.canceled) {
    return undefined;
  }

  if (answer.action === 'delete') {
    return null;
  }

  const { description: _description, color: _color, ...rest } = event;

  // A moment stays a moment, unless it is whole days now.
  const textOf = (field: DateFieldElement) =>
    isMoment(event.start) && !allDay.checked
      ? Temporal.PlainDateTime.from(field.value).toZonedDateTime(zone).toInstant().toString()
      : field.value;

  return {
    ...rest,
    title: title.value,
    start: textOf(start),
    end: textOf(end),
    ...(description.value === '' ? {} : { description: description.value }),
    ...(color.value === ACCENT ? {} : { color: color.value }),
  };
}
