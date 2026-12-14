/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { describe, expect, it, vi } from 'vitest';

import type { VChildren } from '../../../../main/components/shared/vdom/types.js';
import { Fragment, h, render, renderToString } from '../../../../main/components/shared/vdom/vdom.js';

type GreetingProps = {
  name: string;
  children?: VChildren;
};

function Greeting({ name, children }: GreetingProps) {
  return <p class="greeting">Hello {name}{children}</p>;
}

describe('JSX', () => {
  it('makes elements with props and children', () => {
    expect(renderToString(
      <p class="a">
        one {2}
        <b>three</b>
      </p>,
    )).toBe('<p class="a">one 2<b>three</b></p>');
  });

  it('calls a component with its props and children', () => {
    expect(renderToString(<Greeting name="Ann">!</Greeting>)).toBe('<p class="greeting">Hello Ann!</p>');
  });

  it('takes the children of a fragment and nested lists in', () => {
    const items = ['a', 'b'];

    const tree = (
      <ul>
        <>
          <li>first</li>
          {items.map((item) => <li key={item}>{item}</li>)}
        </>
        {false}
      </ul>
    );

    expect(renderToString(tree)).toBe('<ul><li>first</li><li>a</li><li>b</li></ul>');
  });

  it('leaves out a component that gives nothing', () => {
    const Nothing = () => null;

    expect(renderToString(
      <div>
        <Nothing />
      </div>,
    )).toBe('<div></div>');
  });

  it('sets handlers by their DOM names', () => {
    const onclick = vi.fn();
    const container = document.createElement('div');

    render(<button onclick={onclick}>Go</button>, container);
    container.querySelector('button')!.click();

    expect(onclick).toHaveBeenCalledTimes(1);
  });
});

describe('props that are no texts', () => {
  class OptionsElement extends HTMLElement {
    options: readonly string[] = [];

    limit = 0;
  }

  customElements.define('test-vdom-options', OptionsElement);

  it('sets an object and a number as a property, as they are', () => {
    const options = ['a', 'b'];
    const container = document.createElement('div');

    render(<test-vdom-options options={options} limit={3} />, container);

    const element = container.querySelector<OptionsElement>('test-vdom-options')!;

    expect(element.options).toBe(options);
    expect(element.limit).toBe(3);
    expect(element.hasAttribute('options')).toBe(false);
  });

  it('leaves an object out of the HTML', () => {
    expect(renderToString(<test-vdom-options options={['a']} />)).toBe('<test-vdom-options></test-vdom-options>');
  });
});
