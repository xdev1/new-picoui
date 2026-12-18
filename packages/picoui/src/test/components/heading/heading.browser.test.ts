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
