import { html } from 'lit';
import { describe, expect, it, vi } from 'vitest';

import { mountContent } from '../../../main/components/shared/app-content.js';
import '../../../main/lit/index.js';

const nodeOf = (text: string) => () => {
  const node = document.createElement('b');

  node.textContent = text;

  return node;
};

describe('mountContent', () => {
  it('renders what a loaded entry\'s framework renders, and keeps its elements', () => {
    const container = document.createElement('div');
    const template = (name: string) => html`<i>${name}</i>`;
    const mounted = mountContent(container, template('Ada'));
    const element = container.querySelector('i');

    expect(container.textContent).toBe('Ada');
    mounted.update(template('Bob'));
    expect(container.textContent).toBe('Bob');
    expect(container.querySelector('i')).toBe(element);
  });

  it('changes between a framework\'s content and the app\'s node', () => {
    const container = document.createElement('div');
    const mounted = mountContent(container, nodeOf('node'));

    expect(container.querySelector('b')?.textContent).toBe('node');
    mounted.update(html`<i>template</i>`);
    expect(container.querySelector('b')).toBeNull();
    expect(container.textContent).toBe('template');
    mounted.unmount();
    expect(container.childNodes).toHaveLength(0);
  });

  it('warns of a content nothing renders', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const container = document.createElement('div');

    mountContent(container, { unknown: true });
    expect(warn).toHaveBeenCalledOnce();
    expect(container.childNodes).toHaveLength(0);
    warn.mockRestore();
  });
});
