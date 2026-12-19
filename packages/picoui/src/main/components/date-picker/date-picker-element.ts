import { component, createHost } from '../shared/component.js';
import type { DatePicker, DatePickerCalendarSize, DatePickerProperties } from '../shared/date-picker/index.js';
import { createDatePicker } from '../shared/date-picker/index.js';
import { datePickerProps, plainDate, sheetsWidth } from '../shared/date-picker-props.js';
import { pickerThemeOf } from '../shared/picker-theme.js';
import { themedStyles } from '../shared/stylesheet.js';
import { constant } from '../shared/utils.js';

export { DatePickerElement };

const calendarSizes = constant(['default', 'minimal', 'maximal'] as const satisfies readonly DatePickerCalendarSize[]);

const datePickerElementCss = /* css */ `
  :host {
    display: block;
    color: var(--param-text-color);
    font-size: var(--param-large-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  .calendar {
    max-width: 100%;
    font-size: var(--param-font-size);
  }
`;

// Each picker element's rule of its value (what does not fit the mode is left out): its picker's, in its mode.
const valueRules = new WeakMap<HTMLElement, (value: string) => string>();

/**
 * A date picker: the calendar of the date field, always shown. Every mode of the picker (`selectionMode`: dates,
 * weeks, months, quarters, years, times; one, several or a range); its value is the picker's text (`2026-12-04`,
 * `2026-W49`, `2026-12-01,2026-12-14`). Not a form field: in a form, use the date field.
 *
 * ```ts
 * customElements.define('app-date-picker', DatePickerElement);
 * ```
 */
class DatePickerElement extends component({
  description:
    'A date picker: the calendar of the date field, always shown; every mode of the picker. Not a form field: in a form, use the date field.',
  props: {
    value: {
      type: String,
      default: '',
      normalize: (value, element) => valueRules.get(element)?.(value) ?? value,
      attr: {},
      description:
        'The picker\'s text: `2026-12-04`, `2026-W49`, `2026-12`, `2026-Q4`, `2026`, `14:30`, `2026-12-04T14:30`; several comma-separated, a range its two ends; `\'\'` for none. What does not fit the mode is left out.',
    },
    ...datePickerProps,
    calendarSize: {
      type: String,
      default: 'minimal' as DatePickerCalendarSize,
      check: (value) => (calendarSizes as readonly string[]).includes(value),
      attr: { reflected: true },
      description:
        'The days of the adjacent months in a month\'s sheet: `minimal` none, `default` to the full weeks, `maximal` six weeks.',
    },
    accentuateHeader: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'The header in the accent color.',
    },
    showWeekNumbers: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'The week numbers before the rows.',
    },
    highlightCurrent: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Today (this month, this year) in the accent color.',
    },
    highlightWeekends: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'The weekend columns tinted (the locale\'s weekend).',
    },
    disableWeekends: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'The weekend days not selectable.',
    },
    enableCenturyView: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'The decade\'s title leads to a century view.',
    },
    minuteStep: {
      type: Number,
      default: 1,
      check: (value) => Number.isInteger(value) && value >= 1 && value <= 60,
      attr: { reflected: true },
      description: 'The step of the minutes by the arrow keys, from 1 to 60.',
    },
  },
  styles: themedStyles(datePickerElementCss),
  parts: {
    calendar: 'The box of the calendar.',
  },
  events: {
    change: {
      type: Event,
      description: 'The user picked or cleared a value.',
    },
  },
}) {
  readonly #host = createHost(this);

  readonly #calendar: HTMLDivElement;

  #picker: DatePicker;

  // The provider's theme and adapter the picker was made with, and the settings it was given last.
  #pickerConfig: readonly unknown[];

  #pickerSettings: readonly unknown[];

  constructor() {
    super();

    this.#calendar = document.createElement('div');
    this.#calendar.className = 'calendar';
    this.#calendar.setAttribute('part', 'calendar');
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#calendar);

    this.#pickerConfig = this.#configOfPicker();
    this.#pickerSettings = this.#settingsOfPicker();
    this.#picker = this.#createPicker(this.value);
    this.#picker.render(this.#calendar);
    this.#syncValue();

    valueRules.set(this, (value) => {
      this.#syncPicker();

      if (this.#picker.value !== value) {
        this.#picker.value = value;
      }

      return this.#picker.value;
    });

    this.#host.addController({
      hostUpdate: () => this.#render(),
    });
  }

  #configOfPicker(): readonly unknown[] {
    return [this.#host.theme, this.#host.i18n, this.calendar];
  }

  #settingsOfPicker(): readonly unknown[] {
    return [
      this.selectionMode,
      this.minDate,
      this.maxDate,
      this.maxSheetCount,
      this.calendarSize,
      this.accentuateHeader,
      this.showWeekNumbers,
      this.highlightCurrent,
      this.highlightWeekends,
      this.disableWeekends,
      this.enableCenturyView,
      this.minuteStep,
    ];
  }

  #properties(): DatePickerProperties {
    return {
      selectionMode: this.selectionMode,
      minDate: plainDate(this.minDate),
      maxDate: plainDate(this.maxDate),
      maxSheetCount: this.maxSheetCount,
      calendarSize: this.calendarSize,
      accentuateHeader: this.accentuateHeader,
      showWeekNumbers: this.showWeekNumbers,
      highlightCurrent: this.highlightCurrent,
      highlightWeekends: this.highlightWeekends,
      disableWeekends: this.disableWeekends,
      enableCenturyView: this.enableCenturyView,
      minuteStep: this.minuteStep,
    };
  }

  // The picker with the element's properties.
  #createPicker(value: string): DatePicker {
    return createDatePicker({
      ...this.#properties(),
      value,
      calendar: this.calendar,
      theme: pickerThemeOf(this.#host.theme),
      i18n: this.#host.i18n,
      onChange: (value) => this.#userChange(value),
    });
  }

  // The picker as the provider and the properties say: made anew for another theme, adapter or calendar system (it
  // takes them only when made), else given the changed settings. Also before a value is read in the mode.
  #syncPicker(): void {
    const config = this.#configOfPicker();
    const settings = this.#settingsOfPicker();

    if (!same(config, this.#pickerConfig)) {
      this.#pickerConfig = config;
      this.#pickerSettings = settings;
      this.#picker.destroy();
      this.#picker = this.#createPicker(this.value);
      this.#picker.render(this.#calendar);
    } else if (!same(settings, this.#pickerSettings)) {
      this.#pickerSettings = settings;
      this.#picker.update(this.#properties());
    }
  }

  // The value as the picker reads it in its mode (another mode leaves out what does not fit it).
  #syncValue(): void {
    if (this.#picker.value !== this.value) {
      this.#picker.value = this.value;
    }

    if (this.#picker.value !== this.value) {
      this.value = this.#picker.value;
    }
  }

  #userChange(value: string): void {
    this.value = value;
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #render(): void {
    this.#syncPicker();
    this.#syncValue();
    // The picker shows as many sheets as its width takes: the width of the most, at most the element's.
    this.#calendar.style.width = sheetsWidth(this.maxSheetCount, '100%');
  }
}

function same(before: readonly unknown[], after: readonly unknown[]): boolean {
  return before.every((each, index) => each === after[index]);
}
