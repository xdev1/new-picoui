import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDatePicker, createDatePickerTheme } from '../../../../main/components/shared/date-picker/index.js';

describe('renderToString, on a server', () => {
  beforeEach(() => {
    vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2026-03-15'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('runs without a DOM', () => {
    expect(typeof document).toBe('undefined');
    expect(typeof HTMLElement).toBe('undefined');
  });

  it('gives the Declarative Shadow DOM of the container: the styles and the picker', () => {
    const markup = createDatePicker({ value: '2026-12-04' }).renderToString();

    expect(markup).toMatch(
      /^<template shadowrootmode="open"><style>[^<]+<\/style><div class="base"><div class="picker">/,
    );
    expect(markup).toMatch(/<\/div><\/template>$/);
    expect(markup).toContain('>December 2026</button>');
    expect(markup).toMatch(/<div class="cell cell--chosen" role="gridcell" tabindex="0"[^>]*data-date="2026-12-04"/);
    expect(markup.match(/data-date=/g)).toHaveLength(31);
  });

  it('shows what the properties say', () => {
    const markup = createDatePicker({
      selectionMode: 'dateTimeRange',
      value: '2026-03-10T08:00,2026-03-14T17:30',
      maxSheetCount: 2,
      showWeekNumbers: true,
      highlightCurrent: true,
    }).renderToString();

    // Without a width to measure: all sheets the app allows.
    expect(markup.match(/class="sheet"/g)).toHaveLength(2);
    expect(markup).toContain('>March 2026</button>');
    expect(markup).toContain('>April 2026</button>');
    expect(markup).toContain('role="rowheader">12<');
    expect(markup).toMatch(/class="cell cell--today"[^>]*data-date="2026-03-15"/);
    expect(markup.match(/class="[^"]*cell--in-range/g)).toHaveLength(5);
    expect(markup).toContain('value="08" data-slot="0" data-part="hour"');
    expect(markup).toContain('value="05" data-slot="1" data-part="hour"');
  });

  it('has the theme\'s look in its styles: the default one, or the app\'s', () => {
    const theme = createDatePickerTheme({ cellSelectedBackgroundColor: 'rebeccapurple' });

    expect(createDatePicker().renderToString()).not.toContain('--param-');
    expect(createDatePicker().renderToString()).not.toContain('rebeccapurple');
    expect(createDatePicker({ theme }).renderToString()).toContain('background-color: rebeccapurple;');
  });

  it('adds the app\'s styles after the picker\'s', () => {
    const markup = createDatePicker({ styles: '.cell { color: red; }' }).renderToString();

    expect(markup).toMatch(/\.cell \{ color: red; \}<\/style>/);
  });

  it('uses the adapter\'s locale and texts', () => {
    const markup = createDatePicker({
      value: '2026-03-10',
      i18n: {
        currentLocale: () => 'de-DE',
        translate: (_namespace, key) => (key === 'datePickerNavNextMonth' ? 'Nächster <Monat>' : null),
      },
    }).renderToString();

    expect(markup).toContain('>März 2026</button>');
    expect(markup).toContain('aria-label="Nächster &lt;Monat&gt;"');
    expect(markup).toContain('aria-label="Previous month"');
    expect(markup).toContain('aria-label="Dienstag, 10. März 2026"');
  });

  it('a value set later is in the next markup', () => {
    const picker = createDatePicker();

    picker.value = '2027-01-05';
    picker.update({ selectionMode: 'dates' });

    expect(picker.renderToString()).toContain('>January 2027</button>');
    expect(picker.renderToString()).toContain('aria-multiselectable="true"');
  });

  it('a picker of times has no sheets', () => {
    const markup = createDatePicker({ selectionMode: 'time', value: '14:30' }).renderToString();

    expect(markup).toContain('class="picker picker--times-only"');
    expect(markup).not.toContain('role="grid"');
    expect(markup).toContain('value="02" data-slot="0" data-part="hour"');
    expect(markup).toContain('aria-pressed="true" data-slot="0">PM<');
  });

  it('render and destroy are for the browser; destroy without a render does nothing', () => {
    expect(() => createDatePicker().destroy()).not.toThrow();
  });
});
