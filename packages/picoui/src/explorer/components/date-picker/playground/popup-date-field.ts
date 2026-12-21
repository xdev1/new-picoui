import type { DatePickerProperties, DatePickerTheme } from '../../../../main/components/shared/date-picker/index.js';
import { createDatePicker } from '../../../../main/components/shared/date-picker/index.js';
import type { TextFieldElement } from '../../../../main/index.js';
import type { PlaygroundI18n } from './i18n.js';

export type { PopupDateField };
export { createPopupDateField };

// A date field of the playground.
type PopupDateField = {
  // The chosen day; `null` for none.
  readonly date: () => Temporal.PlainDate | null;
  // The days that can be chosen.
  readonly limit: (limits: Pick<DatePickerProperties, 'minDate' | 'maxDate'>) => void;
  // Shows the day again, in the locale of now.
  readonly refresh: () => void;
  // Another theme: a new picker with the day and the limits of the one before.
  readonly setTheme: (theme: DatePickerTheme) => void;
};

type PopupDateFieldParts = {
  // A read-only text field.
  field: TextFieldElement;
  // An empty element with the attribute `popover`.
  popup: HTMLElement;
  i18n: PlaygroundI18n;
  theme: DatePickerTheme;
  // After the user chose or cleared the day.
  onChange: () => void;
};

const tabStopSelector = '[role="gridcell"][tabindex="0"]';

// The fields made so far: each has an anchor name of its own.
let fieldCount = 0;

// What the date picker is for: a date field made of a UI library's text field (here the package's own, read-only)
// and the picker in a popover. The field shows the day in the locale; a click on it, Enter or the arrow down opens
// the picker; a click on a day takes it and closes the popover, a click on the chosen day clears it.
function createPopupDateField({ field, popup, i18n, theme, onChange }: PopupDateFieldParts): PopupDateField {
  const container = document.createElement('div');
  const anchorName = `--date-picker-playground-field-${++fieldCount}`;

  let limits: Pick<DatePickerProperties, 'minDate' | 'maxDate'> = { minDate: null, maxDate: null };

  // A picker has its theme for good.
  const createPicker = (pickerTheme: DatePickerTheme, value: string) =>
    createDatePicker({
      ...limits,
      value,
      i18n: i18n.adapter,
      theme: pickerTheme,
      highlightCurrent: true,
      onChange: () => {
        showDate();
        popup.hidePopover();
        onChange();
      },
    });

  let picker = createPicker(theme, '');

  const date = () => (picker.value === '' ? null : Temporal.PlainDate.from(picker.value));

  // In the picker's calendar, whatever the locale's own.
  const showDate = () => {
    field.value = date()?.toLocaleString(i18n.locale(), { dateStyle: 'medium', calendar: 'gregory' }) ?? '';
  };

  // The popover is placed by CSS at the field, its anchor (`playground.css`). The anchor's name is only known
  // here, so it is set inline.
  field.style.setProperty('anchor-name', anchorName);
  popup.style.setProperty('position-anchor', anchorName);
  popup.append(container);
  picker.render(container);

  // A press on the field closes an open popover (the browser's light dismiss): the click after it must not open it
  // again.
  let wasOpen = false;

  field.addEventListener('pointerdown', () => {
    wasOpen = popup.matches(':popover-open');
  });

  field.addEventListener('click', () => {
    if (!wasOpen) {
      popup.showPopover();
    }
  });

  field.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
      event.preventDefault();
      popup.showPopover();
    }
  });

  // The keyboard goes on in the picker, on the cell in its tab order. Closed, the browser gives the focus back.
  popup.addEventListener('toggle', (event) => {
    if ((event as ToggleEvent).newState === 'open') {
      container.shadowRoot?.querySelector<HTMLElement>(tabStopSelector)?.focus();
    }
  });

  return {
    date,
    limit: (newLimits) => {
      limits = newLimits;
      picker.update(limits);
    },
    refresh: showDate,
    setTheme: (newTheme) => {
      const value = picker.value;

      picker.destroy();
      picker = createPicker(newTheme, value);
      picker.render(container);
    },
  };
}
