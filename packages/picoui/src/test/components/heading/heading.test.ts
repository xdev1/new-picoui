import { describe, expect, it } from 'vitest';

import { HeadingElement } from '../../../main/index.js';

// Its internals, read back: what assistive tech gets (jsdom has no accessibility tree). Kept beside it: a class field
// would be set only after the constructor that attaches them.
const internalsOf = new WeakMap<HTMLElement, ElementInternals>();

class TestHeadingElement extends HeadingElement {
  override attachInternals(): ElementInternals {
    const internals = super.attachInternals();

    internalsOf.set(this, internals);

    return internals;
  }
}

customElements.define('plain-heading', TestHeadingElement);

function mount(html: string): TestHeadingElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as TestHeadingElement;
}

describe('HeadingElement', () => {
  it('shows its text in its slot, at level 2 by default', () => {
    const heading = mount('<plain-heading>Board</plain-heading>');

    expect(heading.level).toBe(2);
    expect(heading.shadowRoot!.querySelector('slot')).not.toBeNull();
    expect(heading.textContent).toBe('Board');
  });

  it('reflects its level; an invalid one throws, an invalid attribute is the default', () => {
    const heading = mount('<plain-heading level="9">Board</plain-heading>');

    expect(heading.level).toBe(2);

    heading.level = 1;
    expect(heading.getAttribute('level')).toBe('1');
    expect(() => (heading.level = 7)).toThrow(RangeError);
    expect(() => (heading.level = 1.5)).toThrow(RangeError);
  });

  it('is a heading of its level for assistive tech', () => {
    const heading = mount('<plain-heading level="3">Board</plain-heading>');

    void heading.shadowRoot;
    expect([internalsOf.get(heading)?.role, internalsOf.get(heading)?.ariaLevel]).toEqual(['heading', '3']);

    heading.level = 1;
    void heading.shadowRoot;
    expect(internalsOf.get(heading)?.ariaLevel).toBe('1');
  });
});
