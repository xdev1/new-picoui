import { afterEach, describe, expect, it } from 'vitest';

import { BadgeElement } from '../../../main/index.js';

customElements.define('plain-badge', class extends BadgeElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html: string): BadgeElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as BadgeElement;
}

const toneOf = (badge: BadgeElement) => badge.shadowRoot!.querySelector<HTMLElement>('[part="badge"]')!.dataset['tone'];

describe('BadgeElement', () => {
  it('shows its content in its tone, neutral without one, and reflects it', () => {
    const badge = mount('<plain-badge>Draft</plain-badge>');

    expect(badge.tone).toBe('neutral');
    expect(toneOf(badge)).toBe('neutral');
    expect(badge.shadowRoot!.querySelector('slot')!.assignedNodes()[0]!.textContent).toBe('Draft');

    badge.tone = 'success';

    expect(badge.getAttribute('tone')).toBe('success');
    expect(toneOf(badge)).toBe('success');
  });

  it('shows its tone as its appearance says: filled without one, the default for an invalid attribute', () => {
    const badge = mount('<plain-badge appearance="dot">Active</plain-badge>');
    const appearanceOf = () => badge.shadowRoot!.querySelector<HTMLElement>('[part="badge"]')!.dataset['appearance'];

    expect([badge.appearance, appearanceOf()]).toEqual(['dot', 'dot']);

    badge.appearance = 'outlined';
    expect([badge.getAttribute('appearance'), appearanceOf()]).toEqual(['outlined', 'outlined']);

    badge.setAttribute('appearance', 'striped');
    expect([badge.appearance, appearanceOf()]).toEqual(['filled', 'filled']);
    expect(() => Reflect.set(badge, 'appearance', 'striped')).toThrow(RangeError);
  });

  it('is neutral with an invalid attribute, and throws for an invalid property', () => {
    const badge = mount('<plain-badge tone="pink">Draft</plain-badge>');

    expect(badge.tone).toBe('neutral');
    expect(() => Reflect.set(badge, 'tone', 'pink')).toThrow(RangeError);
  });
});
