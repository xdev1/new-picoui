import type { DatePicker, DatePickerCalendarSize, DatePickerConfig, DatePickerProperties } from './api/date-picker.js';
import type { OptionalValues } from './api/optional-values.js';
import { TemporalCalendar } from './calendar/temporal-calendar.js';
import { PickerModel } from './model/picker-model.js';
import { selectionModes } from './model/selection-modes.js';
import { createLocalizer } from './texts/localizer.js';
import { createDatePickerTheme } from './themes/default.js';
import { withoutUndefined } from './utils.js';
import { PickerView } from './view/picker-view.js';
import { SHEET_WIDTH_EM, styleSheetOf, styleTextOf } from './view/styles.js';

export { createDatePicker };

// The calendar system of a picker without one in its config: the Gregorian one.
const DEFAULT_CALENDAR = 'gregory';

// The class of the element the picker renders into, the only child of the shadow root.
const BASE_CLASS = 'base';

const MAX_SHEET_COUNT = 3;
const MAX_MINUTE_STEP = 60;

// The font size when none can be read (no layout, as in a test without a browser).
const FALLBACK_FONT_SIZE = 16;

const calendarSizes: readonly DatePickerCalendarSize[] = ['default', 'minimal', 'maximal'];

const defaultProperties: DatePickerProperties = {
  selectionMode: 'date',
  maxSheetCount: 1,
  calendarSize: 'minimal',
  accentuateHeader: false,
  showWeekNumbers: false,
  highlightCurrent: false,
  highlightWeekends: false,
  disableWeekends: false,
  enableCenturyView: false,
  minuteStep: 1,
  minDate: null,
  maxDate: null,
};

/**
 * A date picker without a custom element: it renders into the shadow root of any container (`render`), or as the
 * Declarative Shadow DOM of one (`renderToString`, on the server).
 *
 * @throws RangeError for an invalid property (e.g. a `maxSheetCount` of 4), or a calendar system `Intl` does not have.
 * @throws TypeError for a theme without one of its keys.
 */
function createDatePicker(config: DatePickerConfig = {}): DatePicker {
  const { i18n, onChange, styles = '', theme = createDatePickerTheme() } = config;
  // The picker's CSS in the theme's look, with the app's `styles`: the same text in the browser and on the server.
  const styleText = styleTextOf(theme, styles);
  const localizer = createLocalizer(i18n);
  const calendar = new TemporalCalendar(checkedCalendar(config.calendar ?? DEFAULT_CALENDAR), localizer.locale);
  const startProperties = checkedProperties({ ...defaultProperties, ...givenProperties(config) });
  const model = new PickerModel(calendar, startProperties, config.value ?? '');
  const view = new PickerView({ model, calendar, localizer, perform, requestRender });

  // Where the picker is rendered, and what ends its work there; `null` before `render` and after `destroy`.
  let mount: { base: HTMLElement; work: AbortController } | null = null;
  let renderRequested = false;

  // Renders once all changes of the moment are made: in a microtask.
  function requestRender(): void {
    if (mount === null || renderRequested) {
      return;
    }

    renderRequested = true;

    queueMicrotask(() => {
      renderRequested = false;

      if (mount !== null) {
        view.render(mount.base);
      }
    });
  }

  // An action of the user: the picker shows what it led to, and the app hears of a new value.
  function perform(action: () => void): void {
    const valueBefore = model.value;

    action();
    requestRender();

    if (model.value !== valueBefore) {
      onChange?.(model.value);
    }
  }

  // The picker shows as many sheets as fit side by side into `base`, also when its width changes.
  function watchWidth(base: HTMLElement, signal: AbortSignal): void {
    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      const fontSize = Number.parseFloat(getComputedStyle(base).fontSize) || FALLBACK_FONT_SIZE;
      // Half a pixel more: an element exactly as wide as its sheets may measure a fraction less.
      const width = (entry?.contentRect.width ?? 0) + 0.5;

      if (model.fitSheets(Math.floor(width / (SHEET_WIDTH_EM * fontSize)))) {
        requestRender();
      }
    });

    observer.observe(base);
    signal.addEventListener('abort', () => observer.disconnect());
  }

  return {
    get value() {
      return model.value;
    },

    set value(value: string) {
      model.setValue(String(value));
      requestRender();
    },

    update: (changes) => {
      model.setProperties(checkedProperties({ ...model.properties, ...givenProperties(changes) }));
      requestRender();
    },

    resetView: () => {
      model.resetView();
      requestRender();
    },

    // The markup the server rendered (Declarative Shadow DOM) is kept and brought up to date in place; its `<style>`
    // goes, for the stylesheet all pickers share.
    render: (container) => {
      const root = container.shadowRoot ?? container.attachShadow({ mode: 'open' });
      const base = root.querySelector<HTMLElement>(`.${BASE_CLASS}`) ?? document.createElement('div');
      const work = new AbortController();

      mount?.work.abort();
      mount = { base, work };

      base.className = BASE_CLASS;
      root.adoptedStyleSheets = [styleSheetOf(styleText)];
      root.replaceChildren(base);

      view.listen(base, work.signal);
      watchWidth(base, work.signal);

      // A new language renders again.
      const unsubscribe = i18n?.onChange?.(requestRender);

      work.signal.addEventListener('abort', () => unsubscribe?.());

      view.render(base);
    },

    renderToString: () =>
      `<template shadowrootmode="open"><style>${styleText}</style>`
      + `<div class="${BASE_CLASS}">${view.renderToString()}</div></template>`,

    destroy: () => {
      mount?.work.abort();
      mount = null;
    },
  };
}

// A calendar system by its id, one of those `Intl` has (`Intl.supportedValuesOf('calendar')`).
function checkedCalendar(id: string): string {
  if (!Intl.supportedValuesOf('calendar').includes(id)) {
    throw new RangeError(`Invalid calendar: ${String(id)}`);
  }

  return id;
}

function checkedProperties(properties: DatePickerProperties): DatePickerProperties {
  const { selectionMode, maxSheetCount, calendarSize, minuteStep, minDate, maxDate } = properties;

  if (!Object.hasOwn(selectionModes, selectionMode)) {
    throw new RangeError(`Invalid selection mode: ${String(selectionMode)}`);
  }

  if (!Number.isInteger(maxSheetCount) || maxSheetCount < 1 || maxSheetCount > MAX_SHEET_COUNT) {
    throw new RangeError(
      `The max. sheet count must be a whole number from 1 to ${MAX_SHEET_COUNT}: ${String(maxSheetCount)}`,
    );
  }

  if (!calendarSizes.includes(calendarSize)) {
    throw new RangeError(`Invalid calendar size: ${String(calendarSize)}`);
  }

  if (!Number.isInteger(minuteStep) || minuteStep < 1 || minuteStep > MAX_MINUTE_STEP) {
    throw new RangeError(
      `The minute step must be a whole number from 1 to ${MAX_MINUTE_STEP}: ${String(minuteStep)}`,
    );
  }

  for (const date of [minDate, maxDate]) {
    if (date !== null && !(date instanceof Temporal.PlainDate)) {
      throw new RangeError('minDate and maxDate must be a Temporal.PlainDate or null');
    }
  }

  return properties;
}

// The properties that are given: an `undefined` one changes nothing, and the config's other keys are no properties.
function givenProperties(changes: OptionalValues<DatePickerProperties>): Partial<DatePickerProperties> {
  return Object.fromEntries(
    Object.entries(withoutUndefined(changes)).filter(([key]) => Object.hasOwn(defaultProperties, key)),
  );
}
