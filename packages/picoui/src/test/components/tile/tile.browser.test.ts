import { afterEach, describe, expect, it } from 'vitest';

import '../../../main/ui/tile.js';

afterEach(() => {
  document.body.replaceChildren();
});

describe('TileElement in the browser', () => {
  it('fills its grid cell: the tiles of a row are as high as the highest', () => {
    document.body.innerHTML = `
      <div style="display: grid; grid-template-columns: 12em 12em; gap: 1em">
        <ui-tile heading="Members" description="Add people and set their roles, one by one or many at once."></ui-tile>
        <ui-tile heading="Groups"></ui-tile>
      </div>
    `;

    const [long, short] = [...document.querySelectorAll('ui-tile')].map((tile) =>
      tile.shadowRoot!.querySelector('button')!.getBoundingClientRect()
    );

    expect(long!.height).toBeGreaterThan(50);
    expect(short!.height).toBe(long!.height);
  });

  it('cuts its description after two lines', () => {
    document.body.innerHTML = `
      <ui-tile style="width: 14em" heading="Members" description="${
      'Add people and set their roles. '.repeat(8)
    }"></ui-tile>
    `;

    const description = document.querySelector('ui-tile')!.shadowRoot!.querySelector<HTMLElement>(
      '[part="description"]',
    )!;
    const lineHeight = Number.parseFloat(getComputedStyle(description).lineHeight);

    expect(description.getBoundingClientRect().height).toBeCloseTo(2 * lineHeight, 0);
  });

  it('takes the focus as one button, and none while disabled', () => {
    document.body.innerHTML = '<ui-tile heading="Members"></ui-tile><ui-tile heading="Billing" disabled></ui-tile>';

    const [tile, disabled] = [...document.querySelectorAll('ui-tile')];

    // Rendered: reading the shadow root runs the pending render.
    expect(tile!.shadowRoot!.querySelector('button')).not.toBeNull();

    tile!.focus();
    expect(document.activeElement).toBe(tile);
    expect(tile!.shadowRoot!.activeElement?.localName).toBe('button');

    disabled!.focus();
    expect(document.activeElement).toBe(tile);
  });
});
