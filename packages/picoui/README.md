# pico:ui

UI elements for any stack: custom elements, with React and Vue components on top of them. Form fields, buttons, tabs,
menus, dialogs, toasts, a data table, a tree view, an event calendar, a file upload and the frame of an app, all with
one theme and one set of texts.

An early version: the API may still change with every release.

```sh
npm install picoui
```

For the latest Chrome, Edge, Firefox and Safari. An ES module, without runtime dependencies; React (19 or later) and Vue
(3.5 or later) are needed only for their components.

## Custom elements

An import registers an element, `picoui/all` registers all of them.

```html
<ui-text-field name="city" label="City" description="Where the invoices go"></ui-text-field>
```

```ts
import 'picoui/text-field';

const field = document.querySelector('ui-text-field')!;

field.addEventListener('input', () => console.log(field.value));
```

The fields belong to the `<form>` around them, like the browser's own.

## React

```tsx
import { Button, TextField, useDialogs } from 'picoui/react';

function Example() {
  const dialogs = useDialogs();

  return (
    <>
      <TextField name="city" label="City" onChange={(value) => console.log(value)} />
      <Button onClick={() => dialogs.info({ content: 'The report is ready.' })}>Report</Button>
    </>
  );
}
```

An `icon` may be a CSS image or a React element, e.g. of an icon library:

```tsx
<NavTree items={[{ id: 'users', label: 'Users', href: '/users', icon: <IconUsers /> }]} />;
```

Every component of an element also takes the props of any HTML element (`className`, `title`, `data-*`, `aria-*`,
`onKeyDown`, …), which go to that element:

```tsx
<Button aria-label="Close" data-testid="close" onKeyDown={handleKey}>✕</Button>;
```

## Vue

```vue
<script setup lang="ts">
import { ref } from 'vue';

import { TextField } from 'picoui/vue';

const city = ref('Berlin');
</script>

<template>
  <TextField v-model="city" name="city" label="City" />
</template>
```

An `icon` may be a CSS image or a node of Vue's: `icon: h(IconUsers)`.

## Lit

The elements work in Lit's templates as they are. The entry `picoui/lit` lets the places that take content take
templates, and has a form on a schema (Zod, ArkType, …):

```ts
import { LitElement, html } from 'lit';

import 'picoui/all';
import { DialogsController, FormController } from 'picoui/lit';

class PersonForm extends LitElement {
  readonly #dialogs = new DialogsController(this);
  readonly #form = new FormController(this, personSchema, { onSubmit: (person) => this.#save(person) });

  override render() {
    return html`
      <form ${this.#form.props}>
        <ui-text-field label="Name" ${this.#form.field.name}></ui-text-field>
        <ui-button variant="primary">Save</ui-button>
      </form>
    `;
  }

  async #save(person: Person) {
    const answer = await this.#dialogs.confirm({ content: html`Save <b>${person.name}</b>?` });
    // …
  }
}
```

`ToastsController` and `createDataTableController` take templates too, and so does every `icon`.

## Charts

The package `pico-chartjs` gives the charts of [Chart.js](https://www.chartjs.org) pico:ui's theme, in any stack:

```ts
Chart.register(picouiTheme);
```

## Rich text

The package `pico-tiptap` has two form fields for formatted text, built on [Tiptap](https://tiptap.dev), in any stack:

```html
<ui-rich-text-editor name="description" label="Description"></ui-rich-text-editor>
<ui-block-editor name="page" label="Page"></ui-block-editor>
```

## Managing files

The package `pico-upload-manager` has a table of files, e.g. a record's attachments, with their upload, download, renaming
and deleting, in any stack:

```html
<ui-upload-manager heading="Attachments"></ui-upload-manager>
```

## Choosing files

`<ui-file-picker>` is a dialog like a desktop's file picker, for the files your app has stored: places, folders,
views, type filters and an upload. Your app gives the `service` that lists them:

```html
<ui-file-picker multiple></ui-file-picker>
```

In React and Vue, `useFilePicker()` opens it from code:

```ts
const picker = useFilePicker({ service, places });
const answer = await picker.pick();
```

## Without a bundler

One file for a plain `<script>` (UMD): it registers every element, and the global `picoui` has everything else (the
dialogs, the toasts, the menus, the date picker, the themes), but not the React and the Vue components.

```html
<script src="https://cdn.jsdelivr.net/npm/picoui/dist/picoui.umd.js"></script>

<ui-button>Report</ui-button>

<script>
  const dialogs = new picoui.DialogsController();

  document.querySelector('ui-button').addEventListener('click', () => {
    dialogs.info({ content: 'The report is ready.' });
  });
</script>
```

That address is always the latest version; a page in production names one (`picoui@1.2.3`).

## Theme and texts

`AppRoot` (`<ui-app-root>`) gives everything inside it the theme and the language. Without it: the default theme, English
texts.

```tsx
import { AppRoot, TextField } from 'picoui/react';
import { createTheme } from 'picoui/themes';

const theme = createTheme({ borderRadius: '8px', buttonBorderRadius: '999px' });

function App() {
  return (
    <AppRoot theme={theme}>
      <TextField label="City" />
    </AppRoot>
  );
}
```

In an app with Mantine 9 or Fluent UI 9 there is a theme in the style of each. It reads that library's CSS custom properties, so
it follows the app's own colors; without the library it has the library's default look.

```tsx
import { createFluentTheme, createMantineTheme } from 'picoui/themes';

<AppRoot theme={createMantineTheme()}>…</AppRoot>

// Inside the FluentProvider, which sets the properties.
<FluentProvider theme={webLightTheme}>
  <AppRoot theme={createFluentTheme({ buttonBorderRadius: '999px' })}>…</AppRoot>
</FluentProvider>
```

The font is always the page's: for the same one, `font-family: var(--mantine-font-family)` or `var(--fontFamilyBase)` on an
element around the `AppRoot`. The page's `color-scheme` says whether it is light or dark: Mantine sets it, with Fluent UI
the app does.

For other languages, `AppRoot` takes an adapter of the app's i18n library (`i18n`). English and German texts come with the
package, as MessageFormat 2 messages: `picoui/locales/en.json`, `picoui/locales/de.json`.

## A copy of your own

Instead of installing the package, an app can have its folder as a workspace (`packages/picoui`) and change it as it
likes. The imports stay the same.

```json
{
  "workspaces": ["packages/*"],
  "dependencies": { "picoui": "*" }
}
```

- `npm run dev -w picoui`: the explorer with every element, which shows each change at once.
- `npm run build -w picoui`: the built package, which the app's imports lead to. Or the app sets the condition `source`
  (Vite's `resolve.conditions`, TypeScript's `customConditions`) and needs no build.

## License

MIT. Some icons are copied from other icon sets: their licenses are in `THIRD-PARTY-NOTICES.md`.
