import { afterEach, describe, expect, it } from 'vitest';

import '../../../main/ui/card-button.js';

afterEach(() => {
  document.body.replaceChildren();
});

describe('CardButtonElement in the browser', () => {
  it('fills its grid cell: the card buttons of a row are as high as the highest', () => {
    document.body.innerHTML = `
      <div style="display: grid; grid-template-columns: 12em 12em; gap: 1em">
        <ui-card-button heading="Members" description="Add people and set their roles, one by one or many at once."></ui-card-button>
        <ui-card-button heading="Groups"></ui-card-button>
      </div>
    `;

    const [long, short] = [...document.querySelectorAll('ui-card-button')].map((cardButton) =>
      cardButton.shadowRoot!.querySelector('button')!.getBoundingClientRect()
    );

    expect(long!.height).toBeGreaterThan(50);
    expect(short!.height).toBe(long!.height);
  });

  it('cuts its description after two lines', () => {
    document.body.innerHTML = `
      <ui-card-button style="width: 14em" heading="Members" description="${
      'Add people and set their roles. '.repeat(8)
    }"></ui-card-button>
    `;

    const description = document.querySelector('ui-card-button')!.shadowRoot!.querySelector<HTMLElement>(
      '[part="description"]',
    )!;
    const lineHeight = Number.parseFloat(getComputedStyle(description).lineHeight);

    expect(description.getBoundingClientRect().height).toBeCloseTo(2 * lineHeight, 0);
  });

  it('takes the focus as one button, and none while disabled', () => {
    document.body.innerHTML =
      '<ui-card-button heading="Members"></ui-card-button><ui-card-button heading="Billing" disabled></ui-card-button>';

    const [cardButton, disabled] = [...document.querySelectorAll('ui-card-button')];

    // Rendered: reading the shadow root runs the pending render.
    expect(cardButton!.shadowRoot!.querySelector('button')).not.toBeNull();

    cardButton!.focus();
    expect(document.activeElement).toBe(cardButton);
    expect(cardButton!.shadowRoot!.activeElement?.localName).toBe('button');

    disabled!.focus();
    expect(document.activeElement).toBe(cardButton);
  });
});
