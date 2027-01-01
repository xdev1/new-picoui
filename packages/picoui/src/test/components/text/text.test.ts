import { describe, expect, it } from 'vitest';

import { TextElement } from '../../../main/index.js';

customElements.define('plain-text', class extends TextElement {});

function mount(html: string): TextElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as TextElement;
}

describe('TextElement', () => {
  it('shows its content in its slot, medium by default', () => {
    const text = mount('<plain-text>Last changed on <b>Dec 4</b>.</plain-text>');

    expect(text.size).toBe('medium');
    expect(text.shadowRoot!.querySelector('slot')).not.toBeNull();
    expect(text.textContent).toBe('Last changed on Dec 4.');
  });

  it('reflects its size; an invalid one throws, an invalid attribute is the default', () => {
    const text = mount('<plain-text size="huge">Note</plain-text>');

    expect(text.size).toBe('medium');

    text.size = 'small';
    expect(text.getAttribute('size')).toBe('small');
    expect(() => (text.size = 'tiny' as never)).toThrow(RangeError);
  });

  it('is neutral by default, and reflects its tone; an invalid one throws, an invalid attribute is the default', () => {
    const text = mount('<plain-text tone="loud">Note</plain-text>');

    expect(text.tone).toBe('neutral');

    text.tone = 'muted';
    expect(text.getAttribute('tone')).toBe('muted');
    expect(() => (text.tone = 'info' as never)).toThrow(RangeError);
  });
});
