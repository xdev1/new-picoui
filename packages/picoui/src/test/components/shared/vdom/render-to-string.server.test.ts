import { describe, expect, it } from 'vitest';

import { h, renderToString } from '../../../../main/components/shared/vdom/vdom.js';

// Without a DOM: server-side rendering.
describe('renderToString', () => {
  it('renders elements, texts and numbers', () => {
    expect(renderToString(h('p', { class: 'a' }, 'one ', 2, h('b', null, 'three')))).toBe(
      '<p class="a">one 2<b>three</b></p>',
    );
  });

  it('renders nothing for null, undefined and booleans', () => {
    expect(renderToString(null)).toBe('');
    expect(renderToString(h('p', null, null, 'a', undefined, false, true))).toBe('<p>a</p>');
  });

  it('escapes texts and attributes', () => {
    expect(renderToString(h('div', { title: 'a"b<c>&' }, '<&>"'))).toBe(
      '<div title="a&quot;b&lt;c&gt;&amp;">&lt;&amp;&gt;&quot;</div>',
    );
  });

  it('leaves out handlers, keys, null, undefined and false; true is an attribute without a value', () => {
    const html = renderToString(
      h('div', { key: 'k', onclick: () => {}, hidden: true, title: null, name: undefined, disabled: false }),
    );

    expect(html).toBe('<div hidden></div>');
  });

  it('throws for a function in a prop that is no event handler', () => {
    expect(() => renderToString(h('input', { ref: () => {} }))).toThrow(TypeError);
  });

  it('writes numbers as attribute values', () => {
    expect(renderToString(h('td', { colspan: 2 }))).toBe('<td colspan="2"></td>');
  });

  it('a void element has no end tag', () => {
    expect(renderToString(h('p', null, 'a', h('br'), h('img', { alt: '' }), h('input', { value: '07' })))).toBe(
      '<p>a<br><img alt=""><input value="07"></p>',
    );
  });

  it('an SVG gets its namespace', () => {
    expect(renderToString(h('svg', { viewBox: '0 0 8 8' }, h('path', { d: 'M0 0' })))).toBe(
      '<svg viewBox="0 0 8 8" xmlns="http://www.w3.org/2000/svg"><path d="M0 0"></path></svg>',
    );
  });

  it('flattens arrays of children', () => {
    expect(renderToString(h('ul', null, ['a', 'b'].map((each) => h('li', null, each))))).toBe(
      '<ul><li>a</li><li>b</li></ul>',
    );
  });
});
