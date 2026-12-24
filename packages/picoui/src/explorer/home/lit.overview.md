# Lit

The elements work in Lit's templates as they are: `picoui/all` registers them, an element gets its properties, its
attributes and its listeners like any other. The entry `picoui/lit` adds what a template cannot do by itself: templates
where an element takes content, and a form on a schema.

```sh
npm install picoui lit
```

## Templates as icons and content

The `icon` of an item, and a menu item's `content`, may be a template. An app that uses nothing else of `picoui/lit`
imports it for its effect: `import 'picoui/lit'`.

```html live
<app-people-menu></app-people-menu>
```

```ts live shown
import { html, LitElement } from 'lit';

import 'picoui/lit';
import 'picoui/menu-button';

const person = html`
  <svg viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="7" r="4"></circle>
    <path d="M4 21a8 8 0 0 1 16 0z"></path>
  </svg>
`;

class PeopleMenu extends LitElement {
  readonly #items = [
    { label: 'Ada Lovelace', icon: person },
    { label: 'Alan Turing', icon: person, content: html`Alan <strong>Turing</strong>` },
  ];

  override render() {
    return html`<ui-menu-button .items=${this.#items}>People</ui-menu-button>`;
  }
}

customElements.define('app-people-menu', PeopleMenu);
```

## Dialogs and toasts

`DialogsController` and `ToastsController` have the names and the methods of those of `picoui`, and take a template in
every place. Made with `this`, they have the theme and the texts of the app root the element is in, and its open dialogs
are closed when it goes.

```html live
<app-delete-board></app-delete-board>
```

```ts live shown
import { html, LitElement } from 'lit';

import 'picoui/button';
import { DialogsController, ToastsController } from 'picoui/lit';

class DeleteBoard extends LitElement {
  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  override render() {
    return html`<ui-button danger @click=${this.#delete}>Delete the board</ui-button>`;
  }

  async #delete() {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: html`Delete the board <strong>Roadmap</strong>?`,
      buttons: { confirm: 'Delete' },
    });

    if (!answer.canceled) {
      this.#toasts.success({ message: html`<strong>Roadmap</strong> was deleted.` });
    }
  }
}

customElements.define('app-delete-board', DeleteBoard);
```

## Data table

`createDataTableController()` of `picoui/lit` takes templates for the cells, a row's details, the groups' headers, own
filters and own editors.

```html live
<app-people-table></app-people-table>
```

```ts live shown
import { html, LitElement } from 'lit';

import 'picoui/badge';
import 'picoui/data-table';
import { createDataTableController, localSource } from 'picoui/lit';

type Person = { id: string; name: string; city: string; active: boolean };

const people: readonly Person[] = [
  { id: '1', name: 'Ada Lovelace', city: 'London', active: true },
  { id: '2', name: 'Alan Turing', city: 'Manchester', active: false },
  { id: '3', name: 'Grace Hopper', city: 'New York', active: true },
];

class PeopleTable extends LitElement {
  readonly #controller = createDataTableController<Person>({
    source: localSource(people, { search: ['name', 'city'] }),
    columns: [
      { key: 'name', sortable: true, render: (person) => html`<strong>${person.name}</strong>` },
      { key: 'city', sortable: true },
      {
        key: 'active',
        header: 'Status',
        render: ({ active }) =>
          html`<ui-badge tone=${active ? 'success' : 'neutral'}>${active ? 'Active' : 'Away'}</ui-badge>`,
      },
    ],
  });

  override render() {
    return html`<ui-data-table .controller=${this.#controller}></ui-data-table>`;
  }
}

customElements.define('app-people-table', PeopleTable);
```

## Forms

A `FormController` has the state of a form on a schema: Zod (4.2 and later), ArkType, Valibot, any with Standard
Schema's JSON Schema. Its `props` give the `<form>` its submit, a `field` gives its element the value, the name, the
message and the schema's rules (`required`, the limits).

```html live
<app-sign-up></app-sign-up>
```

```ts live shown
import { html, LitElement } from 'lit';
import { z } from 'zod';

import 'picoui/button';
import 'picoui/checkbox';
import 'picoui/form-actions';
import 'picoui/form-layout';
import { FormController, ToastsController } from 'picoui/lit';
import 'picoui/number-field';
import 'picoui/text-field';

const schema = z.object({
  name: z.string().min(2, 'At least 2 characters.'),
  age: z.number().min(18, 'You must be 18.').nullable(),
  terms: z.literal(true, 'Please accept the terms.'),
});

class SignUp extends LitElement {
  readonly #toasts = new ToastsController(this);

  readonly #form = new FormController(this, schema, {
    onSubmit: ({ name }) => void this.#toasts.success(`Welcome, ${name}!`),
  });

  override render() {
    const { props, field, submitting } = this.#form;

    return html`
      <form ${props}>
        <ui-form-layout>
          <ui-text-field label="Name" ${field.name}></ui-text-field>
          <ui-number-field label="Age" ${field.age}></ui-number-field>
          <ui-checkbox label="I accept the terms" ${field.terms}></ui-checkbox>
          <ui-form-actions>
            <ui-button variant="primary" ?disabled=${submitting}>Sign up</ui-button>
          </ui-form-actions>
        </ui-form-layout>
      </form>
    `;
  }
}

customElements.define('app-sign-up', SignUp);
```

- `field`: the schema's fields, nested like it (`field.address.city`); also to read (`field.name.value`).
- The host renders again with each change: `submitting`, `valid`, `formError`, `isDirty()`.
- `requestSubmit()` submits it from elsewhere, e.g. from a form dialog's loop.
- A field of another form engine: `${bind(…)}` with an object of its `value`, `onChange` and what else it has (`onBlur`,
  `name`, `label`, `error`, `required`, the limits).

## Good to know

- TypeScript does not check Lit's templates: a wrong tag or property in one is no error.
- A property is set with a dot (`.items=${…}`), a boolean attribute with a question mark (`?disabled=${…}`).
- The theme and the language are the app root's, `<ui-app-root .theme=${…} .i18n=${…}>`: there is no component for it.
