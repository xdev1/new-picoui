import type {
  DatePickerCalendarSize,
  DatePickerSelectionMode,
} from '../../main/components/date-field/date-picker/index.js';
import { createDatePicker, createDatePickerTheme } from '../../main/components/date-field/date-picker/index.js';
import { constant } from '../../main/components/shared/utils.js';
import { DemoDateField } from './date-field.js';
import './demo.css';
import { createDemoI18n, setDemoLocale } from './i18n.js';

export { DatePickerDemo };

const SELECTION_MODES = constant<readonly DatePickerSelectionMode[]>([
  'date',
  'dates',
  'dateTime',
  'dateRange',
  'dateTimeRange',
  'time',
  'timeRange',
  'week',
  'weeks',
  'weekRange',
  'month',
  'months',
  'monthRange',
  'quarter',
  'quarters',
  'quarterRange',
  'year',
  'years',
  'yearRange',
]);

// The modes whose sheet is made of days: only they have weekends and week numbers.
const DAY_BASED_MODES = constant<readonly DatePickerSelectionMode[]>([
  'date',
  'dates',
  'dateTime',
  'dateRange',
  'dateTimeRange',
  'week',
  'weeks',
  'weekRange',
]);

// '': the page's language.
const LOCALES = constant(
  [
    ['', 'like the page'],
    ['en-US', 'en-US'],
    ['en-GB', 'en-GB'],
    ['en-GB-u-hc-h12', 'en-GB-u-hc-h12'],
    ['es-ES', 'es-ES'],
    ['fr-FR', 'fr-FR'],
    ['de-DE', 'de-DE'],
    ['de-AT', 'de-AT'],
    ['de-CH', 'de-CH'],
    ['it-IT', 'it-IT'],
    ['ar-SA', 'ar-SA'],
  ] as const,
);

// Right to left.
const RTL_LOCALES = constant(['ar-SA']);

const CALENDAR_SIZES = constant(
  [
    ['default', 'default — show adjacent days/years/decades'],
    ['minimal', 'minimal — hide adjacent days/years/decades'],
    ['maximal', 'maximal — always show 42 days in month view'],
  ] as const,
);

const SHEET_COUNTS = constant(
  [
    ['1', '1'],
    ['2', '2'],
    ['3', '3'],
  ] as const,
);

// Divisors of 60, so the grid is even across the hour.
const MINUTE_STEPS = constant(
  [
    ['1', '1 — every minute'],
    ['5', '5'],
    ['10', '10'],
    ['15', '15 — quarter hours'],
    ['30', '30'],
    ['60', '60 — on the hour'],
  ] as const,
);

// The ready themes of the "Theme" select: the default, and one with a few keys of its own on top of it.
const THEMES = constant(
  [
    ['default', 'Default'],
    ['teal', 'Teal, square'],
  ] as const,
);

const createTheme = (name: string) =>
  name === 'teal'
    ? createDatePickerTheme({
      buttonBorderRadius: '0',
      cellCurrentTextColor: 'light-dark(#0c8599, #3bc9db)',
      cellInRangeBackgroundColor: 'color-mix(in srgb, light-dark(#0c8599, #3bc9db) 15%, transparent)',
      cellSelectedBackgroundColor: 'light-dark(#0c8599, #3bc9db)',
      cellSelectedHoverBackgroundColor: 'light-dark(#0b7285, #66d9e8)',
      focusRingColor: 'light-dark(#0c8599, #3bc9db)',
      headerAccentuatedActiveBackgroundColor: 'light-dark(#0b7285, #66d9e8)',
      headerAccentuatedBackgroundColor: 'light-dark(#0c8599, #3bc9db)',
      headerAccentuatedHoverBackgroundColor: 'light-dark(#0b7285, #66d9e8)',
    })
    : createDatePickerTheme();

// The on/off switches: the property, its label, and whether only the day-based modes have it.
const FLAGS = constant(
  [
    ['accentuateHeader', 'accentuate header', false],
    ['highlightCurrent', 'highlight current', true],
    ['highlightWeekends', 'highlight weekends', true],
    ['disableWeekends', 'disable weekends', true],
    ['showWeekNumbers', 'show week numbers', true],
    ['enableCenturyView', 'enable century view', false],
  ] as const,
);

// On at the start; the others off.
const FLAGS_ON = constant(['accentuateHeader', 'highlightCurrent', 'highlightWeekends', 'showWeekNumbers']);

const options = (items: readonly (readonly [string, string])[], selected: string) =>
  items.map(([value, label]) => `<option value="${value}"${value === selected ? ' selected' : ''}>${label}</option>`)
    .join('');

// The whole demo of the date picker, as a light DOM custom element without attributes, so a page can show it alone
// (index.html) or together with the demos of other components. Exported and not registered: the page registers it
// under a tag name of its choice. The picker on the left with its value below, the controls in a column on the right
// (native selects and checkboxes, and date fields of the demo with this picker in their popup). The locale follows the page (`<html lang>`, through the demo's i18n
// adapter, `i18n.ts`) unless the "Locale" select chooses one.
class DatePickerDemo extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    if (customElements.get('date-picker-demo-date-field') === undefined) {
      customElements.define('date-picker-demo-date-field', DemoDateField);
    }

    this.innerHTML = `
  <div class="date-picker-demo">
    <div class="date-picker-demo__main">
      <div class="date-picker-demo__picker" data-picker></div>
      <p class="date-picker-demo__selection"><code>value</code>: <strong data-value></strong></p>
    </div>
    <form class="date-picker-demo__controls" data-switches>
      <label class="date-picker-demo__row"><span class="date-picker-demo__label">Locale</span>
        <select class="ui-select" name="locale">${options(LOCALES, '')}</select>
      </label>
      <label class="date-picker-demo__row"><span class="date-picker-demo__label">Theme</span>
        <select class="ui-select" name="theme">${options(THEMES, 'default')}</select>
      </label>
      <label class="date-picker-demo__row"><span class="date-picker-demo__label">Selection mode</span>
        <select class="ui-select" name="selectionMode">
          ${options(SELECTION_MODES.map((mode) => [mode, mode] as const), 'date')}
        </select>
      </label>
      <label class="date-picker-demo__row"><span class="date-picker-demo__label">Max. sheets</span>
        <select class="ui-select" name="maxSheetCount">${options(SHEET_COUNTS, '1')}</select>
      </label>
      <label class="date-picker-demo__row"><span class="date-picker-demo__label">Calendar size</span>
        <select class="ui-select" name="calendarSize">${options(CALENDAR_SIZES, 'default')}</select>
      </label>
      <label class="date-picker-demo__row"><span class="date-picker-demo__label">Minute step</span>
        <select class="ui-select" name="minuteStep">${options(MINUTE_STEPS, '15')}</select>
      </label>
      <div class="date-picker-demo__checks">
      ${
      FLAGS.map(([name, label, dayBased]) => `
      <label class="ui-field date-picker-demo__check"${dayBased ? ' data-day-based' : ''}>
        <input class="ui-checkbox" type="checkbox" name="${name}"${
        FLAGS_ON.some((each) => each === name) ? ' checked' : ''
      }> ${label}
      </label>`).join('')
    }
      </div>
      <!-- No <label> around a date field: a click in its popup would reach the label, which clicks the input again. -->
      <div class="date-picker-demo__row"><span class="date-picker-demo__label">Min. date</span>
        <date-picker-demo-date-field name="minDate" label="Min. date"></date-picker-demo-date-field>
      </div>
      <div class="date-picker-demo__row"><span class="date-picker-demo__label">Max. date</span>
        <date-picker-demo-date-field name="maxDate" label="Max. date"></date-picker-demo-date-field>
      </div>
    </form>
  </div>`;

    const form = this.querySelector<HTMLFormElement>('[data-switches]')!;
    let container = this.querySelector<HTMLElement>('[data-picker]')!;
    const main = this.querySelector<HTMLElement>('.date-picker-demo__main')!;
    const value = this.querySelector('[data-value]')!;
    const i18n = createDemoI18n();
    let themeName = 'default';
    let picker = createDatePicker({ i18n, onChange: () => showValue() });

    const showValue = () => {
      value.textContent = picker.value.replaceAll(',', ', ') || '(nothing selected)';
    };

    const apply = () => {
      const data = new FormData(form);
      const locale = String(data.get('locale'));
      const mode = String(data.get('selectionMode')) as DatePickerSelectionMode;
      const date = (name: string) => parseDay(form.querySelector<DemoDateField>(`[name="${name}"]`)!.value);

      // The theme is a part of the config: a new picker, in a new container (the old one keeps its shadow root), with
      // the value of the old one.
      if (data.get('theme') !== themeName) {
        const fresh = document.createElement('div');

        themeName = String(data.get('theme'));
        fresh.className = container.className;
        fresh.dataset['picker'] = '';
        picker.destroy();
        picker = createDatePicker({
          i18n,
          theme: createTheme(themeName),
          value: picker.value,
          onChange: () => showValue(),
        });
        container.replaceWith(fresh);
        container = fresh;
        picker.render(container);
      }

      setDemoLocale(locale === '' ? null : locale);
      // Wider for more sheets (`demo.css`).
      main.dataset['maxSheetCount'] = String(data.get('maxSheetCount'));
      container.dir = RTL_LOCALES.some((each) => each === locale) ? 'rtl' : 'ltr';

      picker.update({
        selectionMode: mode,
        maxSheetCount: Number(data.get('maxSheetCount')),
        calendarSize: String(data.get('calendarSize')) as DatePickerCalendarSize,
        minuteStep: Number(data.get('minuteStep')),
        minDate: date('minDate'),
        maxDate: date('maxDate'),
        ...Object.fromEntries(FLAGS.map(([name]) => [name, data.has(name)])),
      });

      for (const field of form.querySelectorAll<HTMLElement>('[data-day-based]')) {
        field.hidden = !DAY_BASED_MODES.includes(mode);
      }

      showValue();
    };

    form.addEventListener('change', apply);
    apply();
    picker.render(container);
  }
}

// 'YYYY-MM-DD' (a date field's value) as that day in local time.
function parseDay(value: string): Temporal.PlainDate | null {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? Temporal.PlainDate.from(value) : null;
}
