import { GregorianCalendar } from '../core/gregorian-calendar.js';
import { SELECTION_MODES } from '../core/selection-modes.js';
import { createLocalizer } from '../core/texts.js';
import { constant, withoutUndefined } from '../core/utils.js';
import type { DatePicker, DatePickerCalendarSize, DatePickerConfig, DatePickerProperties } from '../index.js';
import { DEFAULT_THEME } from '../themes/default.js';
import type { DatePickerViewProps } from '../view/date-picker-view.js';
import { DatePickerView } from '../view/date-picker-view.js';
import { getStyleSheet, getStyleText, SHEET_WIDTH_EM } from '../view/styles.js';

export { createDatePicker };

const CALENDAR_SIZES = constant<readonly DatePickerCalendarSize[]>(['default', 'minimal', 'maximal']);

const MAX_SHEET_COUNT = 3;

const DEFAULT_PROPERTIES = constant<DatePickerProperties>({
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
});

// The class of the picker's root inside the shadow root.
const BASE_CLASS = 'base';

// The font size when none can be read (no layout, as in a test without a browser).
const FALLBACK_FONT_SIZE = 16;

/**
 * A date picker without a custom element: it renders into the shadow root of any container (`render`), or as the
 * Declarative Shadow DOM of one (`renderToString`, on the server).
 *
 * @throws RangeError for an invalid property (e.g. a `maxSheetCount` of 4).
 */
function createDatePicker(config: DatePickerConfig = {}): DatePicker {
  const { i18n, onChange } = config;
  const styles = config.styles ?? '';
  const theme = config.theme ?? DEFAULT_THEME;
  let properties = checkedProperties({ ...DEFAULT_PROPERTIES, ...propertiesOf(config) });
  let localizer = createLocalizer(i18n);
  // The value's text as last set or changed: a new selection mode reads it again.
  let valueText = config.value ?? '';
  let base: HTMLElement | null = null;
  let updateScheduled = false;
  let unsubscribeI18n: (() => void) | undefined;
  // The sheets that fit side by side (`maxSheetCount` until measured: also on the server), and its observer.
  let fittingSheets = Number.POSITIVE_INFINITY;
  let resizeObserver: ResizeObserver | undefined;
  let viewProps = toViewProps();

  const view = new DatePickerView({
    calendar: new GregorianCalendar(() => localizer.locale),
    getLocale: () => localizer.locale,
    getText: (key) => localizer.text(key),
    getProps: () => viewProps,
    requestUpdate: () => requestUpdate(),
    onChange: () => {
      valueText = view.getValue();
      onChange?.(valueText);
    },
  });

  view.setValue(valueText);

  // Once per task, however many changes.
  function requestUpdate(): void {
    if (updateScheduled || base === null) {
      return;
    }

    updateScheduled = true;

    queueMicrotask(() => {
      updateScheduled = false;

      if (base !== null) {
        renderNow(base);
      }
    });
  }

  function toViewProps(): DatePickerViewProps {
    const { maxSheetCount, ...rest } = properties;

    return { ...rest, sheetCount: Math.max(1, Math.min(maxSheetCount, fittingSheets)) };
  }

  // As many sheets as the target's width takes, each at least `SHEET_WIDTH_EM` wide; a change renders again.
  function observeWidth(target: HTMLElement): void {
    resizeObserver?.disconnect();
    resizeObserver = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(([entry]) => {
      const fontSize = Number.parseFloat(getComputedStyle(target).fontSize) || FALLBACK_FONT_SIZE;
      // Half a pixel more: a picker exactly as wide as its sheets (see `.cal-pane`) may measure a fraction less.
      const fitting = Math.floor(((entry?.contentRect.width ?? 0) + 0.5) / (SHEET_WIDTH_EM * fontSize));

      if (fitting !== fittingSheets) {
        fittingSheets = fitting;
        viewProps = toViewProps();
        requestUpdate();
      }
    });

    resizeObserver?.observe(target);
  }

  function renderNow(target: HTMLElement): void {
    localizer = createLocalizer(i18n);
    view.render(target);
  }

  return {
    get value() {
      return view.getValue();
    },

    set value(value: string) {
      valueText = String(value);
      view.setValue(valueText);
    },

    update: (changes) => {
      const old = properties;

      properties = checkedProperties({ ...properties, ...propertiesOf(changes) });
      viewProps = toViewProps();

      if (properties.selectionMode !== old.selectionMode) {
        view.setValue(valueText);
      } else {
        requestUpdate();
      }
    },

    resetView: () => view.resetView(),

    // The server's shadow root (Declarative Shadow DOM) is taken and rendered again; without one, a new one.
    render: (container) => {
      const root = container.shadowRoot ?? container.attachShadow({ mode: 'open' });
      const target = document.createElement('div');

      target.className = BASE_CLASS;
      root.adoptedStyleSheets = [getStyleSheet(theme, styles)];
      root.replaceChildren(target);
      base = target;
      unsubscribeI18n?.();
      unsubscribeI18n = i18n?.onChange?.(() => requestUpdate());
      observeWidth(target);
      renderNow(target);
    },

    renderToString: () => {
      localizer = createLocalizer(i18n);

      return `<template shadowrootmode="open"><style>${getStyleText(theme, styles)}</style>`
        + `<div class="${BASE_CLASS}">${view.renderToString()}</div></template>`;
    },

    destroy: () => {
      unsubscribeI18n?.();
      unsubscribeI18n = undefined;
      resizeObserver?.disconnect();
      resizeObserver = undefined;
      base = null;
    },
  };
}

function checkedProperties(properties: DatePickerProperties): DatePickerProperties {
  const { selectionMode, maxSheetCount, calendarSize, minuteStep, minDate, maxDate } = properties;

  if (!Object.hasOwn(SELECTION_MODES, selectionMode)) {
    throw new RangeError(`Invalid selection mode: ${String(selectionMode)}`);
  }

  if (!Number.isInteger(maxSheetCount) || maxSheetCount < 1 || maxSheetCount > MAX_SHEET_COUNT) {
    throw new RangeError(
      `The max. sheet count must be a whole number from 1 to ${MAX_SHEET_COUNT}: ${String(maxSheetCount)}`,
    );
  }

  if (!CALENDAR_SIZES.includes(calendarSize)) {
    throw new RangeError(`Invalid calendar size: ${String(calendarSize)}`);
  }

  if (!Number.isInteger(minuteStep) || minuteStep < 1 || minuteStep > 60) {
    throw new RangeError(`The minute step must be a whole number from 1 to 60: ${String(minuteStep)}`);
  }

  for (const date of [minDate, maxDate]) {
    if (date !== null && !(date instanceof Temporal.PlainDate)) {
      throw new RangeError('minDate and maxDate must be a Temporal.PlainDate or null');
    }
  }

  return properties;
}

// The properties that are set: an `undefined` changes nothing. The config's other keys are left out.
function propertiesOf(changes: Partial<DatePickerProperties>): Partial<DatePickerProperties> {
  const given = withoutUndefined(changes);

  return Object.fromEntries(Object.entries(given).filter(([key]) => Object.hasOwn(DEFAULT_PROPERTIES, key)));
}
