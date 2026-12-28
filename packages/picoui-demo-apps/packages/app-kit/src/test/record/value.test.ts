import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  belongsTo,
  choice,
  date,
  email,
  entity,
  fields,
  files,
  list,
  longText,
  number,
  text,
  url,
} from '../../main/index.js';
import type { ValueLinks } from '../../main/record/value-content.js';
import { valueContentOf } from '../../main/record/value-content.js';
import { ValueElement } from '../../main/record/value-element.js';
import { createTexts } from '../../main/texts/texts.js';
import { board, meeting, person } from '../model.js';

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

const bill = entity('bill', {
  fields: {
    lines: list(fields({ board: belongsTo(() => board), price: number({ format: { currency: 'EUR' } }) })),
    scans: files(),
  },
  title: 'lines',
});

const texts = createTexts(undefined, {});
const links: ValueLinks = {
  hrefOf: (target, id) => (target.name === 'board' ? `#/boards/${id}` : undefined),
  urlOf: (file) => `/files/${file.id}`,
};

const contentOf = (path: string, value: unknown) => valueContentOf(note, path, { [path]: value }, texts, links);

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

  it('is a table of a list\'s items where there is room, else their number', () => {
    const record = {
      lines: [{ board: 'b1', price: 12.5 }, { price: 3 }],
      refs: { 'lines.board': [{ id: 'b1', title: 'Finance' }] },
    };

    expect(valueContentOf(bill, 'lines', record, texts, links)).toBe('2');
    expect(valueContentOf(bill, 'lines', record, texts, links, true)).toEqual([{
      text: '',
      table: {
        columns: [{ label: 'Board', numeric: false }, { label: 'Price', numeric: true }],
        rows: [[[{ text: 'Finance', href: '#/boards/b1' }], '€12.50'], ['', '€3.00']],
      },
    }]);
  });

  it('is a link per file', () => {
    expect(valueContentOf(bill, 'scans', { scans: [{ id: 'f1', name: 'a.pdf' }] }, texts, links))
      .toEqual([{ text: 'a.pdf', href: '/files/f1', external: true }]);
  });

  it('is a link to a record that has a page, else its title', () => {
    const refs = { board: [{ id: 'b1', title: 'Finance' }], organization: [{ id: 'o1', title: 'Acme' }] };

    expect(valueContentOf(meeting, 'board', { board: 'b1', refs }, texts, links))
      .toEqual([{ text: 'Finance', href: '#/boards/b1' }]);
    expect(valueContentOf(person, 'organization', { organization: 'o1', refs }, texts, links)).toBe('Acme');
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
