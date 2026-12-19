import { afterEach, describe, expect, it } from 'vitest';

import { AlertElement } from '../../../main/index.js';

// Its internals, read back: what assistive tech gets (jsdom has no accessibility tree). Kept beside it: a class field
// would be set only after the constructor that attaches them.
const internalsOf = new WeakMap<HTMLElement, ElementInternals>();

class TestAlertElement extends AlertElement {
  override attachInternals(): ElementInternals {
    const internals = super.attachInternals();

    internalsOf.set(this, internals);

    return internals;
  }
}

customElements.define('plain-alert', TestAlertElement);

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html: string): AlertElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as AlertElement;
}

const partOf = (alert: AlertElement, part: string) => alert.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`);

describe('AlertElement', () => {
  it('shows its message with its tone\'s icon, without a heading when it has none', () => {
    const alert = mount('<plain-alert>The minutes are not approved yet.</plain-alert>');

    expect(alert.tone).toBe('info');
    expect(partOf(alert, 'alert')!.dataset.tone).toBe('info');
    expect(partOf(alert, 'icon')!.getAttribute('aria-hidden')).toBe('true');
    expect(partOf(alert, 'content')!.querySelector('slot')!.assignedNodes()[0]!.textContent).toBe(
      'The minutes are not approved yet.',
    );
    expect(partOf(alert, 'heading')).toBeNull();
  });

  it('shows its heading, and reflects it', () => {
    const alert = mount('<plain-alert heading="Not approved"></plain-alert>');

    expect(partOf(alert, 'heading')!.textContent).toBe('Not approved');

    alert.heading = 'Approved';

    expect(alert.getAttribute('heading')).toBe('Approved');
    expect(partOf(alert, 'heading')!.textContent).toBe('Approved');
  });

  it('takes a tone as an attribute and a property; an invalid attribute is the default, an invalid property throws', () => {
    const alert = mount('<plain-alert tone="warning"></plain-alert>');

    expect(partOf(alert, 'alert')!.dataset.tone).toBe('warning');

    alert.tone = 'danger';

    expect(alert.getAttribute('tone')).toBe('danger');
    expect(partOf(alert, 'alert')!.dataset.tone).toBe('danger');

    alert.setAttribute('tone', 'loud');

    expect(alert.tone).toBe('info');
    expect(() => {
      alert.tone = 'loud' as never;
    }).toThrow(RangeError);
  });

  it('reflects `banner`', () => {
    const alert = mount('<plain-alert banner></plain-alert>');

    expect(alert.banner).toBe(true);

    alert.banner = false;

    expect(alert.hasAttribute('banner')).toBe(false);
  });

  it('has a close button only when closable, named by the provider\'s text', () => {
    const alert = mount('<plain-alert></plain-alert>');

    expect(partOf(alert, 'close')).toBeNull();

    alert.closable = true;

    expect(alert.getAttribute('closable')).toBe('');
    expect(partOf(alert, 'close')!.getAttribute('aria-label')).toBe('Close');
  });

  it('fires `close` on a click on its close button, and hides itself', () => {
    const alert = mount('<div><plain-alert closable></plain-alert></div>').firstElementChild as AlertElement;
    const events: Event[] = [];
    const bubbled: Event[] = [];

    alert.addEventListener('close', (event) => events.push(event));
    alert.parentElement!.addEventListener('close', (event) => bubbled.push(event));
    partOf(alert, 'close')!.click();

    expect(events.map((event) => [event.type, event.cancelable])).toEqual([['close', true]]);
    expect(bubbled).toEqual([]);
    expect(alert.hidden).toBe(true);
  });

  it('stays when its `close` is canceled', () => {
    const alert = mount('<plain-alert closable></plain-alert>');

    alert.addEventListener('close', (event) => event.preventDefault());
    partOf(alert, 'close')!.click();

    expect(alert.hidden).toBe(false);
  });

  it('is an alert for a warning and a danger, a status for the other tones', () => {
    const alert = mount('<plain-alert></plain-alert>');
    const internals = internalsOf.get(alert)!;

    const roleOf = (tone: AlertElement['tone']) => {
      alert.tone = tone;
      expect(alert.shadowRoot).not.toBeNull();

      return internals.role;
    };

    expect(['info', 'success', 'warning', 'danger'].map((tone) => roleOf(tone as AlertElement['tone']))).toEqual([
      'status',
      'status',
      'alert',
      'alert',
    ]);
  });
});
