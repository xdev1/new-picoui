import type {
  DatePickerCalendarSize,
  DatePickerProperties,
  DatePickerSelectionMode,
} from '../../../../main/components/shared/date-picker/index.js';
import { createDatePicker } from '../../../../main/components/shared/date-picker/index.js';
import { pickerThemeOf } from '../../../../main/components/shared/picker-theme.js';
import { UiConfigLink } from '../../../../main/components/shared/ui-config.js';
import type {
  CheckboxGroupElement,
  RadioGroupElement,
  SelectFieldElement,
  TextFieldElement,
} from '../../../../main/index.js';
// The elements of the controls (`<ui-select-field>`, …).
import '../../../../main/ui/index.js';

import type { PickerFlag } from './data.js';
import {
  calendarSizes,
  calendars,
  flags,
  flagsOn,
  hasDays,
  hasTimes,
  locales,
  minuteSteps,
  selectionModes,
  sheetCounts,
} from './data.js';
import './playground.css';
import { createPlaygroundI18n } from './i18n.js';
import { createPopupDateField } from './popup-date-field.js';

export { DatePickerPlayground as PagePlayground };

const START_LOCALE = 'en-US';
const START_CALENDAR = 'gregory';
const START_MODE: DatePickerSelectionMode = 'date';
const START_SHEET_COUNT = '1';
const START_CALENDAR_SIZE: DatePickerCalendarSize = 'default';
const START_MINUTE_STEP = '15';

const markup = /* html */ `
  <div class="date-picker-playground">
    <div class="date-picker-playground__layout">
      <div class="date-picker-playground__main" data-part="main">
        <div class="date-picker-playground__picker" data-part="picker"></div>
        <div class="date-picker-playground__result">
          <p class="date-picker-playground__value"><code>value</code>: <strong data-part="value"></strong></p>
          <ui-button type="button" size="small" data-part="today">Today</ui-button>
          <ui-button type="button" size="small" data-part="clear">Clear</ui-button>
        </div>
      </div>
      <ui-form-layout class="date-picker-playground__controls" labels="aside" data-part="controls">
        <ui-select-field class="date-picker-playground__select" label="Locale" required data-part="locale"></ui-select-field>
        <ui-select-field
          class="date-picker-playground__select"
          label="Calendar"
          description="The calendar system: its months and years are the sheets'."
          required
          data-part="calendar"
        ></ui-select-field>
        <ui-select-field
          class="date-picker-playground__select"
          label="Selection mode"
          required
          data-part="selectionMode"
        ></ui-select-field>
        <ui-radio-group label="Max. sheets" appearance="segmented" data-part="maxSheetCount"></ui-radio-group>
        <ui-radio-group
          label="Calendar size"
          description="The periods around a sheet's own: shown, hidden, or always six weeks of days."
          appearance="segmented"
          data-part="calendarSize"
        ></ui-radio-group>
        <ui-radio-group
          label="Minute step"
          description="The step of a minute box by the arrow keys and the wheel."
          appearance="segmented"
          data-part="minuteStep"
        ></ui-radio-group>
        <ui-checkbox-group class="date-picker-playground__flags" label="Options" data-part="flags"></ui-checkbox-group>
        <div class="date-picker-playground__limits">
          <span class="date-picker-playground__limit-label" aria-hidden="true">Min. date</span>
          <div class="date-picker-playground__limit-fields">
            <ui-text-field
              class="date-picker-playground__limit"
              label="Min. date"
              placeholder="None"
              readonly
              data-part="minDate"
            ></ui-text-field>
            <span class="date-picker-playground__limit-label" aria-hidden="true">Max. date</span>
            <ui-text-field
              class="date-picker-playground__limit"
              label="Max. date"
              placeholder="None"
              readonly
              data-part="maxDate"
            ></ui-text-field>
          </div>
        </div>
      </ui-form-layout>
      <div class="date-picker-playground__popup" popover data-part="minDatePopup"></div>
      <div class="date-picker-playground__popup" popover data-part="maxDatePopup"></div>
    </div>
  </div>
`;

// The playground of the page "Date picker", on the date picker core (`createDatePicker` of
// `shared/date-picker/`): the picker with its value below it, and beside it a control per property (this package's
// fields), the locale, and two date fields with this picker in their popover (the min. and the max. day). The pickers
// have the explorer's theme: the provider's, as the date field makes the picker's from it.
// A light DOM element, exported and not registered: the explorer registers it.
class DatePickerPlayground extends HTMLElement {
  #rendered = false;

  // Shows the pickers in the provider's theme of now.
  #applyTheme: (() => void) | undefined;

  readonly #config = new UiConfigLink({ config: () => this.#applyTheme?.(), texts: () => {} });

  connectedCallback(): void {
    this.#config.connect(this);

    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  disconnectedCallback(): void {
    this.#config.disconnect();
  }

  #render(): void {
    this.innerHTML = markup;

    const part = <E extends HTMLElement = HTMLElement>(name: string) => partOf<E>(this, name);

    const main = part('main');
    const container = part('picker');
    const value = part('value');
    const localeField = part<SelectFieldElement>('locale');
    const calendarField = part<SelectFieldElement>('calendar');
    const modeField = part<SelectFieldElement>('selectionMode');
    const sheetCountGroup = part<RadioGroupElement>('maxSheetCount');
    const calendarSizeGroup = part<RadioGroupElement>('calendarSize');
    const minuteStepGroup = part<RadioGroupElement>('minuteStep');
    const flagsGroup = part<CheckboxGroupElement>('flags');

    const i18n = createPlaygroundI18n(START_LOCALE);

    const theme = () => pickerThemeOf(this.#config.theme);

    let calendar = START_CALENDAR;

    // The theme and the calendar system are parts of the config: a picker has them for good, so another one is
    // another picker.
    const createPicker = (properties: Partial<DatePickerProperties>, value: string) =>
      createDatePicker({
        ...properties,
        value,
        calendar,
        i18n: i18n.adapter,
        theme: theme(),
        onChange: () => showValue(),
      });

    let properties: Partial<DatePickerProperties> = {};
    let picker = createPicker(properties, '');

    const showValue = () => {
      value.textContent = picker.value.replaceAll(',', ', ') || '(nothing selected)';
    };

    // What the controls say, given to the picker.
    const apply = () => {
      const mode = modeField.value as DatePickerSelectionMode;
      const minDate = minDateField.date();
      const maxDate = maxDateField.date();
      const isOn = (flag: PickerFlag) => flagsGroup.values.includes(flag);

      i18n.setLocale(localeField.value);
      container.dir = new Intl.Locale(i18n.locale()).getTextInfo().direction ?? 'ltr';
      // Wider for more sheets (`date-picker-playground.css`).
      main.dataset['maxSheetCount'] = sheetCountGroup.value;

      properties = {
        selectionMode: mode,
        maxSheetCount: Number(sheetCountGroup.value),
        calendarSize: calendarSizeGroup.value as DatePickerCalendarSize,
        minuteStep: Number(minuteStepGroup.value),
        minDate,
        maxDate,
        accentuateHeader: isOn('accentuateHeader'),
        highlightCurrent: isOn('highlightCurrent'),
        highlightWeekends: isOn('highlightWeekends'),
        disableWeekends: isOn('disableWeekends'),
        showWeekNumbers: isOn('showWeekNumbers'),
        enableCenturyView: isOn('enableCenturyView'),
      };

      // Another calendar system: a new picker without a value (a month's and a year's are the calendar's own).
      if (calendarField.value !== calendar) {
        calendar = calendarField.value;
        picker.destroy();
        picker = createPicker(properties, '');
        picker.render(container);
      } else {
        picker.update(properties);
      }

      // What a mode does not have is off: weekends and week numbers without days, the minute step without times.
      flagsGroup.options = flags.map(({ value, label, ofDays }) => ({
        value,
        label,
        disabled: ofDays && !hasDays(mode),
      }));
      minuteStepGroup.disabled = !hasTimes(mode);

      // Each of the two days limits the other, and both are shown in the locale.
      minDateField.limit({ minDate: null, maxDate });
      maxDateField.limit({ minDate, maxDate: null });
      minDateField.refresh();
      maxDateField.refresh();

      showValue();
    };

    const minDateField = createPopupDateField({
      field: part<TextFieldElement>('minDate'),
      popup: part('minDatePopup'),
      i18n,
      theme: theme(),
      onChange: apply,
    });

    const maxDateField = createPopupDateField({
      field: part<TextFieldElement>('maxDate'),
      popup: part('maxDatePopup'),
      i18n,
      theme: theme(),
      onChange: apply,
    });

    // The options before the values, so the values find them.
    localeField.options = locales.map(option);
    localeField.value = START_LOCALE;
    calendarField.options = calendars;
    calendarField.value = START_CALENDAR;
    modeField.options = selectionModes.map(option);
    modeField.value = START_MODE;
    sheetCountGroup.options = sheetCounts.map(option);
    sheetCountGroup.value = START_SHEET_COUNT;
    calendarSizeGroup.options = calendarSizes;
    calendarSizeGroup.value = START_CALENDAR_SIZE;
    minuteStepGroup.options = minuteSteps.map(option);
    minuteStepGroup.value = START_MINUTE_STEP;
    flagsGroup.options = flags.map(({ value, label }) => ({ value, label }));
    flagsGroup.values = flagsOn;

    part('controls').addEventListener('change', apply);
    part('today').addEventListener('click', () => picker.resetView());

    part('clear').addEventListener('click', () => {
      picker.value = '';
      showValue();
    });

    // New pickers in the same containers, each with the value of the one before.
    this.#applyTheme = () => {
      const value = picker.value;

      picker.destroy();
      picker = createPicker(properties, value);
      picker.render(container);
      minDateField.setTheme(theme());
      maxDateField.setTheme(theme());
    };

    apply();
    picker.render(container);
  }
}

// An option whose label is its value.
function option(value: string): { value: string; label: string } {
  return { value, label: value };
}

function partOf<E extends HTMLElement>(root: ParentNode, name: string): E {
  const part = root.querySelector<E>(`[data-part="${name}"]`);

  if (part === null) {
    throw new Error(`The playground has no part "${name}"`);
  }

  return part;
}
