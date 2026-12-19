import { describe, expect, it } from 'vitest';

import { AlertElement } from '../../../main/index.js';

customElements.define('browser-alert', class extends AlertElement {});

const frames = (count = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));

    step(count);
  });

async function mount(attributes: string): Promise<AlertElement> {
  document.body.innerHTML = `
    <div style="width: 400px">
      <browser-alert ${attributes}>
        The minutes are not approved yet.
        <button slot="actions">Approve</button>
      </browser-alert>
    </div>
  `;

  const alert = document.querySelector<AlertElement>('browser-alert')!;

  // Reading the shadow root runs the first render.
  expect(alert.shadowRoot).not.toBeNull();
  await frames();

  return alert;
}

const partOf = (alert: AlertElement, part: string) => alert.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`)!;

describe('AlertElement in the browser', () => {
  it('is a block with a frame and its tone\'s icon; the icon before the message, the actions after it', async () => {
    const alert = await mount('tone="warning" heading="Not approved"');
    const box = getComputedStyle(partOf(alert, 'alert'));
    const icon = partOf(alert, 'icon');
    const left = (element: Element) => element.getBoundingClientRect().left;

    expect(alert.getBoundingClientRect().width).toBe(400);
    expect(box.borderTopWidth).toBe('1px');
    expect(box.borderTopLeftRadius).not.toBe('0px');
    expect(getComputedStyle(icon).maskImage).toContain('url(');
    expect(icon.getBoundingClientRect().width).toBe(20);
    expect(left(icon)).toBeLessThan(left(partOf(alert, 'content')));
    expect(left(partOf(alert, 'content'))).toBeLessThan(left(alert.querySelector('button')!));
  });

  it('has another color per tone', async () => {
    const colors = new Set<string>();

    for (const tone of ['info', 'success', 'warning', 'danger']) {
      colors.add(getComputedStyle(partOf(await mount(`tone="${tone}"`), 'icon')).backgroundColor);
    }

    expect(colors.size).toBe(4);
  });

  it('has its close button at its end, after the actions; a click hides the alert', async () => {
    const alert = await mount('closable');
    const close = partOf(alert, 'close');

    expect(close.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      alert.querySelector('button')!.getBoundingClientRect().right,
    );
    expect(close.getBoundingClientRect().width).toBe(28);

    close.click();

    expect(alert.getBoundingClientRect().height).toBe(0);
  });

  it('is a strip with only a line below it as a banner', async () => {
    const box = getComputedStyle(partOf(await mount('banner'), 'alert'));

    expect([box.borderTopWidth, box.borderLeftWidth, box.borderBottomWidth]).toEqual(['0px', '0px', '1px']);
    expect(box.borderTopLeftRadius).toBe('0px');
  });
});
