import { describe, expect, it } from 'vitest';

import { CardElement } from '../../../main/index.js';

customElements.define('browser-card', class extends CardElement {});

const frames = (count = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));

    step(count);
  });

describe('CardElement in the browser', () => {
  it('is a block with a frame, as wide as its container; its footer below its content', async () => {
    document.body.innerHTML = `
      <div style="width: 400px">
        <browser-card heading="Next meetings">
          <p style="margin: 0">Content</p>
          <span slot="footer">All meetings</span>
        </browser-card>
      </div>
    `;

    const card = document.querySelector<CardElement>('browser-card')!;

    await frames();

    const surface = card.shadowRoot!.querySelector<HTMLElement>('[part="card"]')!;
    const top = (part: string) => card.shadowRoot!.querySelector(`[part="${part}"]`)!.getBoundingClientRect().top;

    expect(card.getBoundingClientRect().width).toBe(400);
    expect(getComputedStyle(surface).borderTopWidth).toBe('1px');
    expect(top('header')).toBeLessThan(top('body'));
    expect(top('body')).toBeLessThan(top('footer'));
  });
});
