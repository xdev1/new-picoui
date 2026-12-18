import { afterEach, describe, expect, it } from 'vitest';

import { updateDom } from '../../../../main/components/shared/date-picker/view/update-dom.js';

// An element in the document with the given content.
function targetWith(markup: string): HTMLElement {
  const target = document.createElement('div');

  target.innerHTML = markup;
  document.body.append(target);

  return target;
}

describe('updateDom', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('keeps an element and changes only what differs', () => {
    const target = targetWith('<button class="a" title="One" disabled>One</button>');
    const button = target.firstElementChild;

    updateDom(target, '<button class="b" title="One" data-count="2">Two</button>');

    expect(target.firstElementChild).toBe(button);
    expect(target.innerHTML).toBe('<button class="b" title="One" data-count="2">Two</button>');
  });

  it('changes nothing for the same markup', () => {
    const markup = '<div class="a"><span>One</span> and <b>two</b></div><p>Three</p>';
    const target = targetWith(markup);
    const observer = new MutationObserver(() => {});

    observer.observe(target, { subtree: true, childList: true, attributes: true, characterData: true });
    updateDom(target, markup);

    expect(observer.takeRecords()).toEqual([]);
  });

  it('adds what is new and removes what is gone', () => {
    const target = targetWith('<i>1</i><i>2</i>');
    const [first] = target.children;

    updateDom(target, '<i>1</i><i>2</i><i>3</i>');
    expect(target.innerHTML).toBe('<i>1</i><i>2</i><i>3</i>');

    updateDom(target, '<i>one</i>');
    expect(target.innerHTML).toBe('<i>one</i>');
    expect(target.firstElementChild).toBe(first);

    updateDom(target, '');
    expect(target.innerHTML).toBe('');
  });

  it('replaces an element by one of another kind, and a text by an element', () => {
    const target = targetWith('<i>1</i>text');

    updateDom(target, '<b>1</b><u>text</u>');

    expect(target.innerHTML).toBe('<b>1</b><u>text</u>');
  });

  it('keeps the focus', () => {
    const target = targetWith('<p><button>One</button></p>');
    const button = target.querySelector('button');

    button?.focus();
    updateDom(target, '<p class="wide"><button class="pressed">Two</button></p><p>More</p>');

    expect(document.activeElement).toBe(button);
    expect(button?.className).toBe('pressed');
  });

  it('keeps the text typed into an input, until the markup has a new value', () => {
    const target = targetWith('<input value="09">');
    const input = target.querySelector('input');

    if (input === null) {
      throw new Error('No input');
    }

    input.value = '1';
    updateDom(target, '<input value="09" class="digits">');
    expect(input.value).toBe('1');

    updateDom(target, '<input value="10" class="digits">');
    expect(input.value).toBe('10');
  });
});
