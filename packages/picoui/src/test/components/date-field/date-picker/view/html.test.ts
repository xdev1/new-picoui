import { describe, expect, it } from 'vitest';

import { attr, html } from '../../../../../main/components/date-field/date-picker/view/html.js';

describe('html', () => {
  it('escapes the values, in texts and attributes', () => {
    expect(html`<b title="${'a"b\'c'}">${'<&>'}</b>`.text).toBe('<b title="a&quot;b&#39;c">&lt;&amp;&gt;</b>');
  });

  it('inserts markup made by html as it is, and lists joined', () => {
    const items = ['a', '<b>'].map((each) => html`<li>${each}</li>`);

    expect(html`<ul>${items}</ul>`.text).toBe('<ul><li>a</li><li>&lt;b&gt;</li></ul>');
  });

  it('leaves out null, undefined and booleans; numbers as text', () => {
    expect(html`${null}${undefined}${false}${true}${0}${12}`.text).toBe('012');
  });
});

describe('attr', () => {
  it('an attribute that may be left out', () => {
    expect(html`<div${attr('aria-label', 'a"b')}${attr('title', null)}${attr('hidden', true)}${attr('x', false)}>`.text)
      .toBe('<div aria-label="a&quot;b" hidden>');
    expect(attr('data-index', 0).text).toBe(' data-index="0"');
  });
});
