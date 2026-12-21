# Choices

The fields for values out of a list: a select field for a short list, a combo field whose list typing narrows, and an
autocomplete field whose options are loaded while typing. Each takes one value, or several with `multiple`.

## Live demo

```html live
<div class="app-form">
  <ui-select-field label="Size" value="m">
    <ui-option value="s">Small</ui-option>
    <ui-option value="m">Medium</ui-option>
    <ui-option value="l">Large</ui-option>
  </ui-select-field>
  <ui-combo-field label="Languages" multiple></ui-combo-field>
  <ui-autocomplete-field label="Mentor" placeholder="Type a name"></ui-autocomplete-field>
</div>
```

```ts live
import 'picoui/autocomplete-field';
import 'picoui/combo-field';
import 'picoui/select-field';

import { languages, loadPeople } from './data.js';

const combo = document.querySelector('ui-combo-field')!;

combo.options = languages;
combo.values = ['de', 'en'];
document.querySelector('ui-autocomplete-field')!.load = loadPeople;
```

## When to use

- **Select field**: up to a few dozen options the user knows: a country's state, a status.
- **Combo field**: a longer fixed list, in which typing finds an option faster than scrolling.
- **Autocomplete field**: options from a server, too many to load at once: customers, articles.

When not:

- A few options worth seeing all at once: a [radio group](#radio-group) or a [checkbox group](#checkbox-group).
- Any text, with suggestions only as a help: a text field, see [Inputs](#inputs).
- Actions, not values: a menu button, see [Menus](#menus).

## Features

- **Options as data or as markup**: `options`, or `<ui-option>` children. See [Select](#choices/select).
- **Several values**: chips with a remove button each, a limit of chips, or the values as text. See
  [Several values](#choices/several-values).
- **Subtle**: a select without a frame, as wide as its value, for a setting outside a form. See
  [Subtle](#choices/subtle).
- **Typing narrows the list**: see [Combo](#choices/combo).
- **Loaded while typing**: a function of the typed text, the older request aborted. See
  [Autocomplete](#choices/autocomplete).
- **In a form**: one entry per value under its `name`, `required`, a reset. See [In a form](#choices/in-a-form).

## Keyboard

| Key                  | What it does                                                         |
| -------------------- | -------------------------------------------------------------------- |
| Arrow Down, Arrow Up | Opens the list; in it, to the next and the previous option           |
| Alt + Arrow Down     | Opens the list without a highlight; Alt + Arrow Up closes it         |
| Page Down, Page Up   | Ten options down and up                                              |
| Enter                | Picks the highlighted option; with the list closed, submits the form |
| Space                | In a select: opens the list, or picks the highlighted option         |
| Escape               | Closes the list; closed, clears the typed text                       |
| Backspace            | With several values, in an empty input: removes the last one         |
| Letters              | In a select: jumps to the option that starts with them               |

## Good to know

- A field that is not `required` has a clear button once it has a value; a required one cannot be emptied.
- The list is in the browser's top layer: no dialog and no scrolling container cuts it off.
- An autocomplete field's value set by the app needs its label too (`selectedOptions`): the option may not be loaded.
- An option is text only: a label and a description, no content of the app.
