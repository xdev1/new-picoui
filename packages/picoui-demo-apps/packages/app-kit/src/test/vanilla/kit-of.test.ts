import { html, LitElement } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { bind } from 'picoui/lit';

import type { AppKit, DataProvider } from '../../main/index.js';
import {
  appElement,
  bindField,
  defineApp,
  defineDomain,
  entity,
  entityModule,
  fields,
  inMemoryProvider,
  kitOf,
  page,
  seed,
  text,
} from '../../main/index.js';

const team = entity('team', { fields: { name: text({ required: true }) }, title: 'name' });
const domain = defineDomain({ entities: [team] });
const search = fields({ word: text({ required: true, maxLength: 5 }) });

const submitted: unknown[] = [];

// A page of the app's own in Lit, with a form in it.
class LitPage extends LitElement {
  readonly #kit = kitOf(this);

  readonly #form = this.#kit.form(search, {
    submit: (values) => {
      submitted.push(values);
    },
  });

  protected override createRenderRoot() {
    return this;
  }

  protected override render() {
    const { records } = this.#kit.list(team);

    return html`
      <p class="names">${records.map(({ name }) => name).join(', ')}</p>
      <form novalidate @submit=${this.#form.submit}>
        <test-field class="word" ${bind(this.#form.field.word)}></test-field>
      </form>
      <p class="error">${this.#form.field.word.error}</p>
    `;
  }
}

// A template as what a function shows; nothing of the kit knows Lit.
const TemplatePage = ({ kit }: { readonly kit: AppKit }) => html`<b class="count">${kit.list(team).total}</b>`;

const app = defineApp({
  domain,
  title: 'Teams',
  modules: {
    lit: page(LitPage),
    template: page(TemplatePage),
    teams: entityModule(team, { list: [{ field: 'name', render: ({ name }) => html`<i>${name}</i>` }] }),
  },
});

let data: DataProvider;

class TestField extends HTMLElement {
  value = '';
  name = '';
  error = '';
}

customElements.define('test-field', TestField);
customElements.define('test-lit-app', appElement({ root: () => ({ app, data }) }));

function open(hash: string): HTMLElement {
  window.location.hash = hash;
  data = inMemoryProvider(domain, { seed: [seed(team, [{ id: 't1', name: 'Reds' }])] });

  const element = document.createElement('test-lit-app');

  document.body.append(element);

  return element;
}

const type = (field: TestField, value: string) => {
  field.value = value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
};

afterEach(() => {
  document.body.replaceChildren();
  window.location.hash = '';
  submitted.length = 0;
});

describe('an app with components in Lit', () => {
  it('gives an element its data and a form', async () => {
    const element = open('#/lit');

    await vi.waitFor(() => expect(element.querySelector('.names')?.textContent).toBe('Reds'));

    const form = element.querySelector('form') as HTMLFormElement;
    const field = element.querySelector('.word') as TestField;

    expect(field.name).toBe('word');
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(element.querySelector('.error')?.textContent).not.toBe(''));
    expect(submitted).toEqual([]);

    type(field, 'red');
    await vi.waitFor(() => expect(element.querySelector('.error')?.textContent).toBe(''));
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(submitted).toEqual([{ word: 'red' }]));
  });

  it('shows a template of a page and of a column', async () => {
    const element = open('#/template');

    await vi.waitFor(() => expect(element.querySelector('.count')?.textContent).toBe('1'));
    window.location.hash = '#/teams';
    await vi.waitFor(() => expect(element.querySelector('i')?.textContent).toBe('Reds'));
  });
});

describe('bindField', () => {
  it('follows the form by itself, and tells it the user\'s value', async () => {
    let field: TestField | undefined;

    class BoundPage extends HTMLElement {
      readonly #controllers = new Set<Parameters<Parameters<typeof kitOf>[0]['addController']>[0]>();
      readonly kit = kitOf(this);
      readonly form = this.kit.form(search);

      addController(controller: Parameters<Parameters<typeof kitOf>[0]['addController']>[0]): void {
        this.#controllers.add(controller);
      }

      requestUpdate(): void {}

      connectedCallback(): void {
        this.#controllers.forEach((each) => each.hostConnected());
        field = bindField(new TestField(), this.form.field.word);
        this.append(field);
      }

      disconnectedCallback(): void {
        this.#controllers.forEach((each) => each.hostDisconnected());
      }
    }

    const bound = defineApp({ domain, title: 'Bound', home: BoundPage, modules: { teams: team } });

    customElements.define('test-bound-app', appElement({ root: () => ({ app: bound, data }) }));
    window.location.hash = '#/';
    data = inMemoryProvider(domain, {});
    document.body.append(document.createElement('test-bound-app'));
    await vi.waitFor(() => expect(field).toBeDefined());

    const { form } = document.querySelector('*:has(> test-field)') as BoundPage;

    type(field as TestField, 'red');
    expect(form.isDirty()).toBe(true);
    expect(form.values()).toEqual({ word: 'red' });
    form.reset();
    expect(field?.value).toBe('');
    await form.requestSubmit();
    expect(field?.error).not.toBe('');
  });
});
