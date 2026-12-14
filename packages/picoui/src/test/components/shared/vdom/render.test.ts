import { describe, expect, it, vi } from 'vitest';

import { h, render } from '../../../../main/components/shared/vdom/vdom.js';

function mount(...trees: Parameters<typeof render>[0][]): HTMLElement {
  const container = document.createElement('div');

  for (const tree of trees) {
    render(tree, container);
  }

  return container;
}

describe('render: the first time', () => {
  it('creates the elements, texts and numbers', () => {
    const container = mount(h('p', { class: 'a' }, 'one ', 2, h('b', null, 'three')));

    expect(container.innerHTML).toBe('<p class="a">one 2<b>three</b></p>');
  });

  it('flattens arrays of children', () => {
    const container = mount(h('ul', null, ['a', 'b'].map((each) => h('li', null, each)), h('li', null, 'c')));

    expect(container.textContent).toBe('abc');
  });

  it('leaves out null, undefined and false props, and sets true as an empty attribute', () => {
    const container = mount(h('button', { hidden: true, disabled: false, title: null, name: undefined }));

    expect(container.innerHTML).toBe('<button hidden=""></button>');
  });

  it('renders null and undefined children as empty texts (they keep their places)', () => {
    const container = mount(h('p', null, null, 'a', undefined));

    expect(container.firstElementChild?.childNodes).toHaveLength(3);
    expect(container.textContent).toBe('a');
  });

  it('sets a prop the element has as a property, else as an attribute', () => {
    const container = mount(h('input', { value: 'x', role: 'spinbutton', 'aria-label': 'Hour', 'data-key': 'h' }));
    const input = container.querySelector('input')!;

    expect(input.value).toBe('x');
    expect(input.getAttribute('role')).toBe('spinbutton');
    expect(input.getAttribute('aria-label')).toBe('Hour');
    expect(input.dataset['key']).toBe('h');
  });

  it('sets class and style as attributes', () => {
    const container = mount(h('div', { class: 'a b', style: 'color: red' }));

    expect(container.firstElementChild?.className).toBe('a b');
    expect(container.firstElementChild?.getAttribute('style')).toBe('color: red');
  });

  it('creates an SVG and its children in the SVG namespace, its props as attributes', () => {
    const container = mount(h('svg', { viewBox: '0 0 8 8' }, h('path', { d: 'M0 0' })));
    const svg = container.querySelector('svg')!;

    expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(svg.querySelector('path')?.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(svg.getAttribute('viewBox')).toBe('0 0 8 8');
  });

  it('the children of a foreignObject are HTML again, also when patched', () => {
    const tree = (text: string) =>
      h('svg', null, h('foreignObject', { width: 10 }, h('div', { class: 'a' }, h('span', null, text))));

    const container = mount(tree('x'));
    const foreignObject = container.querySelector('foreignObject')!;

    expect(foreignObject.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(foreignObject.getAttribute('width')).toBe('10');
    expect(container.querySelector('div')?.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
    expect(container.querySelector('div')?.className).toBe('a');

    render(
      h('svg', null, h('foreignObject', { width: 10 }, h('p', null, 'y'), h('svg', null, h('circle')))),
      container,
    );

    expect(container.querySelector('p')?.namespaceURI).toBe('http://www.w3.org/1999/xhtml');
    expect(container.querySelector('circle')?.namespaceURI).toBe('http://www.w3.org/2000/svg');
  });

  it('sets on… as event handlers, also of a more specific event', () => {
    const onclick = vi.fn((event: MouseEvent) => event.button);
    const container = mount(h('button', { onclick }));

    container.querySelector('button')!.click();

    expect(onclick).toHaveReturnedWith(0);
  });

  it('sets an event handler on an SVG element as a handler', () => {
    const onclick = vi.fn();
    const container = mount(h('svg', null, h('circle', { onclick })));
    const circle = container.querySelector('circle')!;

    circle.dispatchEvent(new Event('click'));

    expect(onclick).toHaveBeenCalledOnce();
    expect(circle.hasAttribute('onclick')).toBe(false);
  });

  it('sets a read-only property as an attribute', () => {
    const container = mount(h('div', null, h('button', { form: 'f' }), h('input', { list: 'l' })));

    expect(container.innerHTML).toBe('<div><button form="f"></button><input list="l"></div>');
  });

  it('renders boolean children as empty texts', () => {
    const container = mount(h('p', null, false, 'a', true));

    expect(container.firstElementChild?.childNodes).toHaveLength(3);
    expect(container.textContent).toBe('a');
  });

  it('throws for a function in a prop that is no event handler', () => {
    expect(() => mount(h('input', { ref: () => {} }))).toThrow(TypeError);
  });

  it('sets a function as a property of an element that has one for it, and takes it back', () => {
    class Loader extends HTMLElement {
      load: (() => string) | null = null;
    }

    customElements.define('vdom-test-loader', Loader);

    const container = document.createElement('div');
    const load = () => 'loaded';

    render(h('vdom-test-loader', { load }), container);

    expect((container.firstElementChild as Loader).load).toBe(load);

    render(h('vdom-test-loader', null), container);

    expect((container.firstElementChild as Loader).load).toBeNull();
  });

  it('ignores the props a development JSX transform adds', () => {
    expect(mount(h('div', { class: 'c', __source: { fileName: 'x.tsx' }, __self: {} })).innerHTML)
      .toBe('<div class="c"></div>');
  });

  it('takes the key of a component for its element, so its element moves with it', () => {
    const Item = ({ name }: { name: string; key?: string }) => h('li', null, name);
    const container = document.createElement('ul');
    const list = (names: string[]) => h('ul', null, names.map((name) => h(Item, { key: name, name })));

    render(list(['a', 'b']), container);

    const first = container.querySelector('li');

    render(list(['b', 'a']), container);

    expect(container.querySelectorAll('li')[1]).toBe(first);
    expect(first?.textContent).toBe('a');
  });

  it('never sets key', () => {
    expect(mount(h('div', { key: 'k', class: 'c' })).innerHTML).toBe('<div class="c"></div>');
  });

  it('replaces what the container had', () => {
    const container = document.createElement('div');

    container.innerHTML = '<span>old</span>';
    render(h('p', null, 'new'), container);

    expect(container.innerHTML).toBe('<p>new</p>');
  });
});

describe('render: again', () => {
  it('keeps the nodes and patches what changed', () => {
    const container = mount(h('p', { class: 'a' }, h('b', null, 'x')));
    const [p, b] = [container.querySelector('p'), container.querySelector('b')];

    render(h('p', { class: 'c' }, h('b', null, 'y')), container);

    expect(container.querySelector('p')).toBe(p);
    expect(container.querySelector('b')).toBe(b);
    expect(container.innerHTML).toBe('<p class="c"><b>y</b></p>');
  });

  it('sets true again as a boolean property, and as an empty attribute', () => {
    const container = mount(
      h('button', { 'data-on': false, disabled: false }),
      h('button', { 'data-on': true, disabled: true }),
    );

    expect(container.innerHTML).toBe('<button data-on="" disabled=""></button>');
    expect(container.querySelector('button')?.disabled).toBe(true);
  });

  it('removes a prop that is gone or became null or false', () => {
    const container = mount(h('div', { title: 't', role: 'r', hidden: true }), h('div', { role: null, hidden: false }));

    expect(container.innerHTML).toBe('<div></div>');
  });

  it('resets a property whose prop is gone', () => {
    const container = mount(
      h('div', null, h('input', { type: 'checkbox', checked: true }), h('input', { value: 'a' })),
      h('div', null, h('input', { type: 'checkbox', checked: false }), h('input', null)),
    );
    const [checkbox, text] = container.querySelectorAll('input');

    expect(checkbox?.checked).toBe(false);
    expect(text?.value).toBe('');
  });

  it('keeps a property the user changed when its prop did not change', () => {
    const container = mount(h('input', { value: 'a' }));
    const input = container.querySelector('input')!;

    input.value = 'typed';
    render(h('input', { value: 'a' }), container);

    expect(input.value).toBe('typed');
  });

  it('replaces and removes event handlers', () => {
    const first = vi.fn();
    const second = vi.fn();
    const container = mount(h('button', { onclick: first }), h('button', { onclick: second }));
    const button = container.querySelector('button')!;

    button.click();
    render(h('button', null), container);
    button.click();

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it('replaces an element whose tag changed', () => {
    const container = mount(h('div', null, h('span', null, 'a')), h('div', null, h('em', null, 'a')));

    expect(container.innerHTML).toBe('<div><em>a</em></div>');
  });

  it('switches between a text, an element and nothing', () => {
    const container = mount(h('p', null, 'a'));

    render(h('p', null, h('b', null, 'b')), container);
    expect(container.innerHTML).toBe('<p><b>b</b></p>');

    render(h('p', null, null), container);
    expect(container.textContent).toBe('');

    render(h('p', null, 'c'), container);
    expect(container.innerHTML).toBe('<p>c</p>');
  });

  it('a changed text keeps its node, also from and to nothing', () => {
    const container = mount(h('p', null, 'a'));
    const text = container.querySelector('p')!.firstChild;

    render(h('p', null, 'b'), container);
    expect(container.querySelector('p')!.firstChild).toBe(text);
    expect(text?.nodeValue).toBe('b');

    render(h('p', null, null), container);
    render(h('p', null, 3), container);
    expect(container.querySelector('p')!.firstChild).toBe(text);
    expect(text?.nodeValue).toBe('3');
  });

  it('skips a subtree that is the same object as last time', () => {
    const unchanged = h('b', { class: 'a' }, 'x');
    const container = mount(h('p', null, unchanged, h('i', null, 'y')));
    const bold = container.querySelector('b')!;

    // Changed outside: a skipped subtree is not looked at.
    bold.className = 'outside';
    render(h('p', null, unchanged, h('i', null, 'z')), container);

    expect(bold.className).toBe('outside');
    expect(container.querySelector('i')?.textContent).toBe('z');
  });

  it('adds and removes children at the end', () => {
    const container = mount(h('ul', null, h('li', null, 'a')));

    render(h('ul', null, h('li', null, 'a'), h('li', null, 'b'), h('li', null, 'c')), container);
    expect(container.textContent).toBe('abc');

    render(h('ul', null, h('li', null, 'a')), container);
    expect(container.innerHTML).toBe('<ul><li>a</li></ul>');
  });

  it('renders anew when the container was emptied', () => {
    const container = mount(h('p', null, 'a'));

    container.replaceChildren();
    render(h('p', null, 'b'), container);

    expect(container.innerHTML).toBe('<p>b</p>');
  });

  it('keeps the trees of several containers apart', () => {
    const first = mount(h('p', null, 'a'));
    const second = mount(h('div', null, 'b'));

    render(h('p', null, 'c'), first);

    expect(first.innerHTML).toBe('<p>c</p>');
    expect(second.innerHTML).toBe('<div>b</div>');
  });
});

describe('render: keys', () => {
  it('a child with a key keeps its DOM node when it moves', () => {
    const container = mount(h('ul', null, h('li', { key: 'a' }, 'A'), h('li', { key: 'b' }, 'B')));
    const [a, b] = container.querySelectorAll('li');

    render(h('ul', null, h('li', { key: 'b' }, 'B'), h('li', { key: 'a' }, 'A')), container);

    expect([...container.querySelectorAll('li')]).toEqual([b, a]);
    expect(container.textContent).toBe('BA');
  });

  it('a new key is inserted, one that is gone removed', () => {
    const container = mount(h('div', null, h('input', { key: 'hour' }), h('input', { key: 'minute' })));
    const minute = container.querySelectorAll('input')[1];

    render(h('div', null, h('input', { key: 'minute' }), h('span', { key: 'meridiem' }, 'AM')), container);

    expect(container.querySelector('input')).toBe(minute);
    expect(container.firstElementChild?.innerHTML).toBe('<input><span>AM</span>');
  });

  it('a keyed input keeps its focus when a sibling before it goes', () => {
    const container = mount(h('div', null, h('span', { key: 'label' }, 'Time'), h('input', { key: 'hour' })));

    document.body.append(container);
    container.querySelector('input')!.focus();
    render(h('div', null, h('input', { key: 'hour' })), container);

    expect(document.activeElement).toBe(container.querySelector('input'));
    container.remove();
  });

  it('patches a moved child', () => {
    const container = mount(h('ul', null, h('li', { key: 'a' }, 'A'), h('li', { key: 'b' }, 'B')));
    const a = container.querySelector('li');

    render(h('ul', null, h('li', { key: 'b' }, 'B'), h('li', { key: 'a', class: 'x' }, 'A2')), container);

    expect(container.querySelectorAll('li')[1]).toBe(a);
    expect(a?.outerHTML).toBe('<li class="x">A2</li>');
  });

  it('children without keys are matched by position, beside keyed ones', () => {
    const container = mount(h('p', null, 'a', h('b', null, 'x'), h('i', { key: 'k' }, 'k')));
    const bold = container.querySelector('b');

    render(h('p', null, h('i', { key: 'k' }, 'k'), 'c', h('b', null, 'y')), container);

    expect(container.innerHTML).toBe('<p><i>k</i>c<b>y</b></p>');
    expect(container.querySelector('b')).not.toBe(bold);
  });

  it('inserts and removes in the middle, keeping the nodes before and after', () => {
    const list = (...keys: string[]) => h('ul', null, keys.map((key) => h('li', { key }, key)));
    const container = mount(list('a', 'b', 'c', 'd'));
    const [a, , , d] = container.querySelectorAll('li');

    render(list('a', 'x', 'c', 'y', 'd'), container);

    expect(container.textContent).toBe('axcyd');
    expect(container.querySelector('li')).toBe(a);
    expect(container.querySelector('li:last-child')).toBe(d);
  });

  it('grows and shrinks children without keys at the end', () => {
    const container = mount(h('p', null, 'a', h('b', null, 'b')));
    const bold = container.querySelector('b');

    render(h('p', null, 'a', h('b', null, 'b2'), h('i', null, 'c')), container);
    expect(container.innerHTML).toBe('<p>a<b>b2</b><i>c</i></p>');
    expect(container.querySelector('b')).toBe(bold);

    render(h('p', null, 'a'), container);
    expect(container.innerHTML).toBe('<p>a</p>');
  });

  it('replaces an element of another tag at the end, beside unchanged ones', () => {
    const list = (last: string) => h('ul', null, h('li', { key: 'a' }, 'a'), h(last, { key: 'z' }, 'z'));

    expect(mount(list('li'), list('p')).innerHTML).toBe('<ul><li>a</li><p>z</p></ul>');
  });

  it('moves only the children that left their order: a swap is two moves', () => {
    const list = (...keys: string[]) => h('ul', null, keys.map((key) => h('li', { key }, key)));
    const container = mount(list('a', 'b', 'c', 'd', 'e', 'f'));
    const ul = container.querySelector('ul')!;
    const insertBefore = vi.spyOn(ul, 'insertBefore');

    render(list('a', 'e', 'c', 'd', 'b', 'f'), container);

    expect(container.textContent).toBe('aecdbf');
    expect(insertBefore).toHaveBeenCalledTimes(2);
  });

  it('moving one child to the end moves only it: a focused sibling keeps its focus', () => {
    const list = (...keys: string[]) => h('div', null, keys.map((key) => h('input', { key, name: key })));
    const container = mount(list('a', 'b', 'c', 'd'));
    const insertBefore = vi.spyOn(container.firstElementChild!, 'insertBefore');

    document.body.append(container);
    container.querySelector<HTMLInputElement>('[name=c]')!.focus();
    render(list('b', 'c', 'd', 'a'), container);

    expect(insertBefore).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(container.querySelector('[name=c]'));
    container.remove();
  });

  it('puts children in any new order, with new and removed ones', () => {
    const list = (keys: string) => h('ul', null, [...keys].map((key) => h('li', { key }, key)));
    const orders = ['abcdefgh', 'hgfedcba', 'cxaegbzh', 'bdfhaceg', 'yzx', '', 'gfeabcd', 'abcdefgh'];
    const container = mount(list(orders[0]!));

    for (const order of orders) {
      const nodes = new Map([...container.querySelectorAll('li')].map((li) => [li.textContent, li]));

      render(list(order), container);

      expect(container.textContent).toBe(order);

      for (const li of container.querySelectorAll('li')) {
        expect(nodes.get(li.textContent) ?? li).toBe(li);
      }
    }
  });

  it('removes old children of a duplicate key', () => {
    const container = mount(
      h('ul', null, h('li', { key: 'a' }, 'a1'), h('li', { key: 'a' }, 'a2')),
      h('ul', null, h('li', { key: 'b' }, 'b')),
    );

    expect(container.innerHTML).toBe('<ul><li>b</li></ul>');
  });

  it('a boolean child becomes an element and back', () => {
    const container = mount(h('p', null, false, 'x'), h('p', null, h('b', null, 'y'), 'x'), h('p', null, true, 'x'));

    expect(container.innerHTML).toBe('<p>x</p>');
  });

  it('a key never clashes with a position', () => {
    const container = mount(h('ul', null, h('li', null, 'zero'), h('li', { key: 0 }, 'key 0')));

    render(h('ul', null, h('li', { key: 0 }, 'key 0'), h('li', null, 'zero')), container);

    expect(container.textContent).toBe('key 0zero');
  });
});
