import { afterEach, describe, expect, it } from 'vitest';

import { LinkElement } from '../../../main/index.js';

customElements.define('browser-link', class extends LinkElement {});

afterEach(() => {
  document.body.replaceChildren();
});

describe('LinkElement in the browser', () => {
  it('gives its own link and the link in its content the same look, in the size of the text around it', () => {
    document.body.innerHTML = `
      <p style="font-size: 13px">
        <browser-link href="#own">Own</browser-link>
        <browser-link><a href="#slotted">Slotted</a></browser-link>
        <a href="#plain" style="color: rgb(1, 2, 3)">Plain</a>
      </p>
    `;

    const [own, slotted] = [...document.querySelectorAll<LinkElement>('browser-link')];
    // Reading the shadow roots runs their pending renders.
    const ownStyle = getComputedStyle(own!.shadowRoot!.querySelector('a')!);
    const slottedStyle = getComputedStyle(slotted!.shadowRoot!.host.querySelector('a')!);

    expect(ownStyle.color).toBe(slottedStyle.color);
    expect(ownStyle.color).not.toBe('rgb(1, 2, 3)');
    expect([ownStyle.textDecorationLine, slottedStyle.textDecorationLine]).toEqual(['underline', 'underline']);
    expect([ownStyle.fontSize, slottedStyle.fontSize]).toEqual(['13px', '13px']);
    expect(getComputedStyle(own!).display).toBe('inline');
  });

  it('takes the focus with its own link', () => {
    document.body.innerHTML = '<browser-link href="#own">Own</browser-link>';

    const link = document.querySelector<LinkElement>('browser-link')!;

    const anchor = link.shadowRoot!.querySelector('a');

    link.focus();

    expect(link.shadowRoot!.activeElement).toBe(anchor);
  });
});
