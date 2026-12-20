import { describe, expect, it, vi } from 'vitest';

import type { VElement } from '../../../../main/components/shared/vdom/types.js';
import { h, hydrate, render, renderToString } from '../../../../main/components/shared/vdom/vdom.js';

// A container with what a server gave for the tree, parsed by the browser.
function served(tree: VElement): HTMLElement {
  const container = document.createElement('div');

  container.innerHTML = renderToString(tree);

  return container;
}

describe('hydrate', () => {
  it('keeps the server\'s elements, and gives them the handlers and the properties', () => {
    const onClick = vi.fn();
    const tree = (label: string) =>
      h('div', { class: 'box' }, h('button', { type: 'button', onclick: onClick }, label), h('input', { value: 'a' }));
    const container = served(tree('Save'));
    const box = container.firstElementChild!;
    const button = container.querySelector('button')!;
    const input = container.querySelector('input')!;

    hydrate(tree('Save'), container);

    expect(container.firstElementChild).toBe(box);
    expect(container.querySelector('button')).toBe(button);
    expect(container.querySelector('input')).toBe(input);

    button.click();
    expect(onClick).toHaveBeenCalledOnce();

    // A render after it changes the same elements.
    render(tree('Send'), container);
    expect(container.querySelector('button')).toBe(button);
    expect(button.textContent).toBe('Send');
  });

  it('gives a child that is nothing its empty text, so the elements after it stay', () => {
    const tree = (heading: string) =>
      h('div', null, heading === '' ? null : h('b', null, heading), h('span', { class: 'actions' }, h('slot', null)));
    const container = served(tree(''));
    const actions = container.querySelector('.actions')!;

    hydrate(tree(''), container);

    expect(container.querySelector('.actions')).toBe(actions);
    expect(container.firstElementChild!.childNodes).toHaveLength(2);

    render(tree('Next'), container);
    expect(container.querySelector('.actions')).toBe(actions);
    expect(container.querySelector('b')!.textContent).toBe('Next');
  });

  it('brings up to date what differs: an attribute, a text, an element of another kind', () => {
    const container = served(
      h('div', { class: 'old', hidden: true }, h('i', null, 'one'), 'text', h('p', null, 'two')),
    );
    const paragraph = container.querySelector('p')!;

    hydrate(h('div', { class: 'new', hidden: false }, h('b', null, 'one'), 'other', h('p', null, 'three')), container);

    expect(container.innerHTML).toBe('<div class="new"><b>one</b>other<p>three</p></div>');
    expect(container.querySelector('p')).toBe(paragraph);
  });

  it('renders anew over markup of another root element, and into an empty container', () => {
    const container = served(h('section', null, 'old'));

    hydrate(h('div', null, 'new'), container);
    expect(container.innerHTML).toBe('<div>new</div>');

    const empty = document.createElement('div');

    hydrate(h('div', null, 'new'), empty);
    expect(empty.innerHTML).toBe('<div>new</div>');
  });

  it('takes away what the server had too much', () => {
    const container = served(h('ul', null, h('li', null, 'a'), h('li', null, 'b'), h('li', null, 'c')));

    hydrate(h('ul', null, h('li', null, 'a')), container);
    expect(container.innerHTML).toBe('<ul><li>a</li></ul>');
  });
});
