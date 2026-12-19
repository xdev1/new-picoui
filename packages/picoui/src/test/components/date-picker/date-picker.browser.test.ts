import { afterEach, describe, expect, it, vi } from 'vitest';

import { DatePickerElement } from '../../../main/index.js';

customElements.define('browser-date-picker', class extends DatePickerElement {});

afterEach(() => {
  document.body.replaceChildren();
});

// The tops of the weeks of each sheet: of the first cell with a day in each row.
function weekTopsOf(element: DatePickerElement): number[][] {
  const root = element.shadowRoot!.querySelector('[part="calendar"]')!.shadowRoot!;

  return [...root.querySelectorAll('[role="grid"]')].map((grid) =>
    [...grid.querySelectorAll('[role="row"]')]
      .map((row) => row.querySelector('.cell'))
      .filter((cell) => cell !== null)
      .map((cell) => Math.round(cell.getBoundingClientRect().top))
  );
}

describe('the sheets of a date picker side by side', () => {
  it('have their weeks on one line, whatever the months have', async () => {
    // December 2026 has five weeks, January 2027 six.
    document.body.innerHTML =
      '<browser-date-picker value="2026-12-04" selection-mode="dateRange" max-sheet-count="2" style="width: 40em">'
      + '</browser-date-picker>';

    const picker = document.querySelector<DatePickerElement>('browser-date-picker')!;

    await vi.waitFor(() => {
      const [december, january] = weekTopsOf(picker);

      expect(december).toHaveLength(5);
      expect(january).toHaveLength(6);
      expect(january!.slice(0, 5)).toEqual(december);
    });
  });
});
