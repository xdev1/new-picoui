import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AnyEntity } from '../../main/api/index.js';
import { choice, date, email, entity, longText, text, url } from '../../main/index.js';
import { valueContentOf } from '../../main/record/value-content.js';
import { ValueElement } from '../../main/record/value-element.js';
import { createTexts } from '../../main/texts/texts.js';
import { meeting, person } from '../model.js';

const note = entity('note', {
  fields: {
    title: text(),
    mail: email(),
    site: url(),
    body: longText(),
    day: date(),
    state: choice(['open', 'done'], { tones: { done: 'success' } }),
    tags: choice(['a', 'b'], { multiple: true }),
  },
  title: 'title',
});

const texts = createTexts(undefined, {});
const hrefOf = (target: AnyEntity, id: string) => (target.name === 'board' ? `#/boards/${id}` : undefined);

const contentOf = (path: string, value: unknown) => valueContentOf(note, path, { [path]: value }, texts, hrefOf);

describe('what a value shows', () => {
  it('is a plain text where it is no more than that', () => {
    expect(contentOf('title', 'Hello')).toBe('Hello');
    expect(contentOf('title', '')).toBe('');
    expect(contentOf('body', 'One line')).toBe('One line');
    expect(contentOf('day', Temporal.PlainDate.from('2026-12-04'))).toBe('Dec 4, 2026');
    expect(contentOf('tags', ['a', 'b'])).toBe('A, B');
  });

  it('has parts for links, badges and lines', () => {
    expect(contentOf('mail', 'a@b.de')).toEqual([{ text: 'a@b.de', href: 'mailto:a@b.de' }]);
    expect(contentOf('site', 'https://a.de/')).toEqual([{ text: 'a.de', href: 'https://a.de/', external: true }]);
    expect(contentOf('body', 'One\nTwo')).toEqual([{ text: 'One\nTwo' }]);
    expect(contentOf('state', 'done')).toEqual([{ text: 'Done', tone: 'success' }]);
  });

  it('is a link to a record that has a page, else its title', () => {
    const refs = { board: [{ id: 'b1', title: 'Finance' }], organization: [{ id: 'o1', title: 'Acme' }] };

    expect(valueContentOf(meeting, 'board', { board: 'b1', refs }, texts, hrefOf))
      .toEqual([{ text: 'Finance', href: '#/boards/b1' }]);
    expect(valueContentOf(person, 'organization', { organization: 'o1', refs }, texts, hrefOf)).toBe('Acme');
  });
});

describe('the values\' element', () => {
  customElements.define('test-value', ValueElement);

  afterEach(() => document.body.replaceChildren());

  it('draws links, badges and texts', () => {
    const element = document.createElement('test-value') as ValueElement;

    element.parts = [{ text: 'Finance', href: '#/boards/b1' }, { text: ', ' }, { text: 'Done', tone: 'success' }];
    document.body.append(element);

    const [link, badge] = element.shadowRoot?.querySelectorAll('span > *') ?? [];

    expect(element.shadowRoot?.querySelector('span')?.textContent).toBe('Finance, Done');
    expect(link).toMatchObject({ href: '#/boards/b1', target: '' });
    expect(badge).toMatchObject({ tone: 'success' });
  });

  it('opens a link out of the app in a new tab', async () => {
    const element = document.createElement('test-value') as ValueElement;

    element.parts = [{ text: 'a.de', href: 'https://a.de/', external: true }];
    document.body.append(element);

    await vi.waitFor(() =>
      expect(element.shadowRoot?.querySelector('span > *')).toMatchObject({ target: '_blank', rel: 'noreferrer' })
    );
  });
});
