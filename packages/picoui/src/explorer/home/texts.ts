import { textSources } from '../../../.generated/examples/text-sources.js';
import type { SelectFieldElement, TextFieldElement } from '../../main/index.js';

export type { TextsModule };
export { createTexts };

// The home's module "Texts": every text of the package, by the part it belongs to: its key, its default (the
// function of the master, `texts/en.ts`, as it is written there) and below it its message in the chosen language (a
// file of `locales/`, as it ships). The defaults are written by `npm run examples`; a language's file is loaded
// when it is chosen first, and a new file is a new language by itself.

type Messages = Readonly<Record<string, string>>;

type TextsModule = {
  /** The module's content. */
  element: HTMLElement;
  /** Shows the messages of a language (its file's name; none or an unknown one: the first). */
  choose: (language: string) => void;
};

// The languages' files, each loaded when asked for.
const languageFiles = import.meta.glob<Messages>('../../../locales/*.json', { import: 'default' });

// The languages by their files' names, English first.
const languages: readonly string[] = Object.keys(languageFiles)
  .map((path) => path.slice(path.lastIndexOf('/') + 1, -'.json'.length))
  .sort((one, other) => Number(other === 'en') - Number(one === 'en') || one.localeCompare(other));

// The parts by the prefix of their keys; a key with none of them is a field's.
const groups: readonly (readonly [prefix: string, label: string])[] = [
  ['combo', 'Choice fields'],
  ['menu', 'Menus'],
  ['pagination', 'Pagination'],
  ['table', 'Data table'],
  ['dialog', 'Dialogs'],
  ['toast', 'Toasts'],
  ['statusView', 'Status view'],
  ['login', 'Login'],
  ['navTree', 'Nav tree'],
  ['topBar', 'Top bar'],
  ['quickSearch', 'Quick search'],
  ['calendar', 'Event calendar'],
  ['splitPanel', 'Split panel'],
  ['listDetail', 'List with detail'],
  ['cockpit', 'Cockpit'],
  ['appFrame', 'App frame'],
  ['breadcrumb', 'Breadcrumb'],
  ['alert', 'Alert'],
  ['fileUpload', 'File upload'],
  ['filePicker', 'File picker'],
  ['datePicker', 'Date picker'],
];

const FIELDS_GROUP = 'Fields';

// A prefix ends where the next word starts: `table` is not the prefix of a key `tablet…`.
const groupOf = (key: string): string =>
  groups.find(([prefix]) => key.startsWith(prefix) && /^[A-Z]/.test(key.slice(prefix.length)))?.[1] ?? FIELDS_GROUP;

const escaped = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// A language's own name ("Deutsch"), with its file's name.
function languageLabel(language: string): string {
  let name: string | undefined;

  try {
    name = new Intl.DisplayNames([language], { type: 'language' }).of(language);
  } catch {
    // A file's name that is no language tag: the name alone.
  }

  return name === undefined || name === language ? language : `${name} (${language})`;
}

const rowHtml = (key: string, message: string | undefined) => `
  <tr>
    <th scope="row"><code>${key}</code></th>
    <td>
      <pre class="explorer__text-default"><code>${textSources[key]}</code></pre>
      ${
  message === undefined
    ? '<span class="explorer__text-missing">No message: the default shows.</span>'
    : `<pre class="explorer__text-message"><code>${escaped(message)}</code></pre>`
}
    </td>
  </tr>
`;

// The keys that have every word, in the key or in the language's message.
function keysWith(messages: Messages, words: readonly string[]): readonly string[] {
  return Object.keys(textSources).filter((key) => {
    const text = `${key} ${messages[key] ?? ''}`.toLowerCase();

    return words.every((word) => text.includes(word));
  });
}

// How many texts there are ("303 texts", filtered "12 of 303 texts"), and how many the language has no message for.
function countText(shown: number, messages: Messages): string {
  const keys = Object.keys(textSources);
  const missing = keys.filter((key) => messages[key] === undefined).length;
  const texts = `${shown < keys.length ? `${shown} of ` : ''}${keys.length} ${keys.length === 1 ? 'text' : 'texts'}`;

  return missing === 0 ? texts : `${texts}, ${missing} without a message in this language`;
}

// The tables of the keys, by their parts.
function tablesHtml(messages: Messages, shown: readonly string[]): string {
  return [...Map.groupBy(shown, groupOf)].map(([group, keys]) => `
    <ui-heading level="2" class="example-page__heading">${group}</ui-heading>
    <table class="explorer__texts">
      <thead><tr><th scope="col">Key</th><th scope="col">Default, and the language's message</th></tr></thead>
      <tbody>${keys.map((key) => rowHtml(key, messages[key])).join('')}</tbody>
    </table>
  `).join('');
}

const introduction = `
  <ui-heading level="1" class="example-page__title">Texts</ui-heading>
  <p>
    Every text of the elements, in the namespace <code>ui</code>. The default is a function of the package, in
    English: what an element shows without an adapter, or where the adapter has no translation. Below it the message
    of the chosen language as it ships (<code>picoui/locales/…json</code>, MessageFormat 2), for the app's i18n
    library.
  </p>
  <div class="explorer__texts-controls">
    <ui-text-field class="explorer__home-filter" label="Filter" placeholder="Filter the texts" clearable>
    </ui-text-field>
    <ui-select-field class="explorer__texts-language" label="Language" required></ui-select-field>
  </div>
  <p class="explorer__texts-count" role="status" data-count></p>
  <div data-texts></div>
  <ui-status-view kind="no-results" hidden></ui-status-view>
`;

/** The module; `onChoose(language)`: the user chose a language. */
function createTexts(onChoose: (language: string) => void): TextsModule {
  const page = document.createElement('div');

  page.className = 'example-page explorer__texts-page';
  page.innerHTML = introduction;

  const filter = page.querySelector<TextFieldElement>('ui-text-field')!;
  const select = page.querySelector<SelectFieldElement>('ui-select-field')!;
  const tables = page.querySelector<HTMLElement>('[data-texts]')!;
  const count = page.querySelector<HTMLElement>('[data-count]')!;
  const nothing = page.querySelector<HTMLElement>('ui-status-view')!;
  const loaded = new Map<string, Messages>();

  // The language shown, or the one that loads.
  let chosen = '';

  const show = (): void => {
    const messages = loaded.get(chosen);

    if (messages === undefined) {
      return;
    }

    const shown = keysWith(messages, filter.value.toLowerCase().split(/\s+/).filter((word) => word !== ''));

    count.textContent = countText(shown.length, messages);
    tables.innerHTML = tablesHtml(messages, shown);
    nothing.hidden = shown.length > 0;
  };

  const choose = (asked: string): void => {
    const language = languages.includes(asked) ? asked : languages[0];

    if (language === undefined || language === chosen) {
      return;
    }

    chosen = language;
    select.value = language;

    if (loaded.has(language)) {
      show();

      return;
    }

    void languageFiles[`../../../locales/${language}.json`]!().then((messages) => {
      loaded.set(language, messages);

      // Not when another language was chosen meanwhile.
      if (chosen === language) {
        show();
      }
    });
  };

  select.options = languages.map((language) => ({ value: language, label: languageLabel(language) }));
  filter.addEventListener('input', show);

  select.addEventListener('change', () => {
    if (select.value !== chosen) {
      onChoose(select.value);
      choose(select.value);
    }
  });

  return { element: page, choose };
}
