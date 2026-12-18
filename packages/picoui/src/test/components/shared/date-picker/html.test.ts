import { describe, expect, it } from 'vitest';

import { attr, classNames, html } from '../../../../main/components/shared/date-picker/view/html.js';

describe('html', () => {
  it('escapes every value, in a text and in an attribute', () => {
    const name = '<b>"Tom" & \'Jerry\'</b>';

    expect(html`<p title="${name}">${name}</p>`.text).toBe(
      '<p title="&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;">&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;</p>',
    );
  });

  it('inserts markup made by html as it is, also a list of it', () => {
    const items = ['a', '<'].map((item) => html`<li>${item}</li>`);

    expect(html`<ul>${items}</ul>`.text).toBe('<ul><li>a</li><li>&lt;</li></ul>');
  });

  it('inserts nothing for null, undefined and a boolean; a number as it is', () => {
    expect(html`<p>${null}${undefined}${false}${true}${0}</p>`.text).toBe('<p>0</p>');
  });

  it('attr leaves an attribute out, or writes it with its escaped value', () => {
    expect(html`<a${attr('title', null)}${attr('hidden', false)}></a>`.text).toBe('<a></a>');
    expect(html`<a${attr('title', 'a "b"')}${attr('hidden', true)}${attr('tabindex', 0)}></a>`.text).toBe(
      '<a title="a &quot;b&quot;" hidden tabindex="0"></a>',
    );
  });

  it('classNames joins the names that are on', () => {
    expect(classNames({ cell: true, 'cell--chosen': false, 'cell--today': true })).toBe('cell cell--today');
    expect(classNames({ cell: false })).toBe('');
  });
});
