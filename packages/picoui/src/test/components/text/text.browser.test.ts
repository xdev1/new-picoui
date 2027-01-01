import { expect, it } from 'vitest';

import { TextElement } from '../../../main/index.js';

customElements.define('browser-text', class extends TextElement {});

it('has the color of its tone', () => {
  document.body.innerHTML = '<browser-text>Note</browser-text>';

  const text = document.querySelector<TextElement>('browser-text')!;
  const colorOf = (tone: TextElement['tone']) => {
    text.tone = tone;
    void text.shadowRoot;

    return getComputedStyle(text).color;
  };

  // In a light scheme: the theme's muted text and danger colors, the design language's status colors.
  expect(colorOf('muted')).toBe('rgb(102, 102, 102)');
  expect(colorOf('success')).toBe('rgb(43, 138, 62)');
  expect(colorOf('warning')).toBe('rgb(179, 92, 0)');
  expect(colorOf('danger')).toBe('rgb(179, 20, 31)');
  expect(colorOf('neutral')).toBe('rgb(0, 0, 0)');
});
