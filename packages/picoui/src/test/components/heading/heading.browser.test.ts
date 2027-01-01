import { expect, it } from 'vitest';

import { HeadingElement } from '../../../main/index.js';

customElements.define('browser-heading', class extends HeadingElement {});

it('has the theme\'s size for its level', () => {
  document.body.innerHTML = '<browser-heading level="3">Board</browser-heading>';

  const heading = document.querySelector<HeadingElement>('browser-heading')!;

  void heading.shadowRoot;
  expect(getComputedStyle(heading).fontSize).toBe('18px');

  heading.level = 1;
  expect(getComputedStyle(heading).fontSize).toBe('28px');

  heading.removeAttribute('level');
  expect(getComputedStyle(heading).fontSize).toBe('22px');
});

it('has the size of another level with a `size`, whatever its own level', () => {
  document.body.innerHTML = '<browser-heading level="1" size="3">Board</browser-heading>';

  const heading = document.querySelector<HeadingElement>('browser-heading')!;

  void heading.shadowRoot;
  expect(getComputedStyle(heading).fontSize).toBe('18px');

  heading.level = 6;
  expect(getComputedStyle(heading).fontSize).toBe('18px');

  // Larger than its level's, and the default level's size too.
  heading.size = 1;
  expect(getComputedStyle(heading).fontSize).toBe('28px');

  heading.size = 2;
  expect(getComputedStyle(heading).fontSize).toBe('22px');

  heading.size = null;
  expect(getComputedStyle(heading).fontSize).toBe('12px');
});
