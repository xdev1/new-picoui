import { constant } from '../main/components/shared/utils.js';
import type {
  AppRootElement,
  CockpitCloseDetail,
  CockpitElement,
  NavTreeItem,
  NavTreeNavigateDetail,
  RadioGroupElement,
  UiTheme,
} from '../main/index.js';
import { createUiTheme } from '../main/themes/index.js';
// Every element under the design language's prefix (`<ui-text-field>`, …).
import '../main/ui/index.js';

import { ApiReference } from './api/api-reference.js';
import { BoardManagerDemo } from './react/board-manager/app/board-manager-demo.js';
import { FileCenterDemo } from './react/file-center/app/file-center-demo.js';
import type { DemoStack } from './stack.js';
import { chooseStack, currentStack, onStackChange, stackOf } from './stack.js';
import './demo.css';

import type { DemoPage } from './demo-page.js';
import { createDemoPage } from './demo-page.js';
import { demoI18nAdapter } from './i18n.js';
import { icons } from './icons.js';
import { GROUP_ICONS, PAGE_ICONS } from './page-icons.js';
import { ExamplePage, hasExamples } from './react/example-page.js';

export { UiDemo };

// The theme switch's other theme: rounder fields and round buttons.
const ROUND_LOOK = constant({
  borderRadius: '8px',
  buttonBorderRadius: '999px',
  popupBorderRadius: '10px',
  focusRingOffset: '2px',
});

// The themes of the settings, by the theme and the fields' messages (`<theme>/<messages>`), each made once: a
// stylesheet is kept per theme object. The start's choices need none: the default theme.
const THEMES = constant({
  'default/inline': createUiTheme({ errorPlacement: 'inline' }),
  'round/overlay': createUiTheme(ROUND_LOOK),
  'round/inline': createUiTheme({ ...ROUND_LOOK, errorPlacement: 'inline' }),
});

// The pages of the components, each written in Markdown (`src/demo/**/<id>.md`).
const COMPONENT_PAGES = constant([
  {
    id: 'inputs',
    title: 'Inputs',
    group: 'Fields',
    description: 'The text, textarea, email, password and number fields',
  },
  {
    id: 'choices',
    title: 'Choices',
    group: 'Fields',
    description: 'The select, combo and autocomplete fields',
  },
  {
    id: 'date-field',
    title: 'Date field',
    group: 'Fields',
    description: 'A field for every mode of the date picker',
  },
  {
    id: 'checkbox',
    title: 'Checkbox',
    group: 'Fields',
    description: 'One box with its label',
  },
  {
    id: 'switch',
    title: 'Switch',
    group: 'Fields',
    description: 'The checkbox as a switch',
  },
  {
    id: 'checkbox-group',
    title: 'Checkbox group',
    group: 'Fields',
    description: 'A checkbox per option',
  },
  {
    id: 'radio-group',
    title: 'Radio group',
    group: 'Fields',
    description: 'A radio button per option, also segmented',
  },
  {
    id: 'buttons',
    title: 'Buttons',
    group: 'Fields',
    description: 'The button in its variants and sizes',
  },
  {
    id: 'tabs',
    title: 'Tabs',
    group: 'Fields',
    description: 'A row or a column of tabs with their panels',
  },
  {
    id: 'form-layout',
    title: 'Form layout',
    group: 'Fields',
    description: 'Labels above or aside, and form sections',
  },
  {
    id: 'data-table',
    title: 'Data table',
    group: 'Data',
    description: 'Paging, filters, actions, editing, groups',
  },
  {
    id: 'date-picker',
    title: 'Date picker',
    group: 'Data',
    description: 'The calendar behind the date field',
  },
  {
    id: 'file-upload',
    title: 'File upload',
    group: 'Data',
    description: 'A dropzone with the list of its files',
  },
  {
    id: 'upload-manager',
    title: 'Upload manager',
    group: 'Data',
    description: 'The files of one place, with upload, rename and download',
  },
  {
    id: 'tree-view',
    title: 'Tree view',
    group: 'Data',
    description: 'A tree of nodes of any depth, one of them selected',
  },
  {
    id: 'badge',
    title: 'Badge',
    group: 'Data',
    description: 'A short text in a pill, e.g. a status',
  },
  {
    id: 'status-view',
    title: 'Status view',
    group: 'App frame',
    description: 'Why there is nothing to show: empty, not found, an error',
  },
  {
    id: 'login',
    title: 'Login',
    group: 'App frame',
    description: 'The login screen around the app\'s form',
  },
  {
    id: 'nav-tree',
    title: 'Nav tree',
    group: 'App frame',
    description: 'The navigation of a sidebar: groups, folders, items',
  },
  {
    id: 'top-bar',
    title: 'Top bar',
    group: 'App frame',
    description: 'The same navigation as one dark line',
  },
  {
    id: 'cockpit',
    title: 'Cockpit',
    group: 'App frame',
    description: 'The frame of an app, like the one around this demo',
  },
  {
    id: 'app-frame',
    title: 'App frame',
    group: 'App frame',
    description: 'The header of an app: its modules as tabs, the breadcrumb',
  },
  {
    id: 'page-header',
    title: 'Page header',
    group: 'App frame',
    description: 'A page\'s title with its badges, subtitle and actions',
  },
  {
    id: 'dialogs',
    title: 'Dialogs',
    group: 'Overlays',
    description: 'Messages, questions, forms and progress as promises',
  },
  {
    id: 'toasts',
    title: 'Toasts',
    group: 'Overlays',
    description: 'Short notes that go by themselves',
  },
  {
    id: 'menus',
    title: 'Menus',
    group: 'Overlays',
    description: 'Menu buttons, submenus, item menus, a context menu',
  },
]);

// The guides: pages written in Markdown without a reference, the same for every stack (`stack`: the one of their
// examples).
const GUIDE_PAGES = constant([
  {
    id: 'angular',
    title: 'Angular',
    group: 'Guides',
    description: 'The custom elements in an Angular app, without wrappers',
    stack: 'angular',
  },
]);

// The pages of a whole app each: the app's element (registered as `<ui-…-demo>`) is the page, without the sides of a
// component's page. The app has the hash after its id (`#board-manager/boards/b1`: its router's).
const APP_PAGES = constant([
  {
    id: 'board-manager',
    title: 'Board manager',
    group: 'Apps',
    description: 'A whole app: boards, meetings, agendas, minutes, members',
    tag: 'ui-board-manager-demo',
  },
  {
    id: 'file-center',
    title: 'File center',
    group: 'Apps',
    description: 'A whole app: storages, folders and files, favorites, a trash',
    tag: 'ui-file-center-demo',
  },
]);

// The side of a framework (`React`, `Vue`) for a component that has none there yet.
function noComponentHtml(framework: string): string {
  return `
    <ui-status-view kind="empty" heading="No ${framework} component yet"
      message="This element has no ${framework} component of its own so far. Until then, ${framework} renders the custom element itself.">
    </ui-status-view>
  `;
}

// The classes of the pages' elements by their tags; each is registered as a subclass.
const demoClasses: Readonly<Record<string, CustomElementConstructor>> = {
  'ui-api-reference': ApiReference,
  'ui-example-page': ExamplePage,
  'ui-board-manager-demo': BoardManagerDemo,
  'ui-file-center-demo': FileCenterDemo,
};

// A stack's side of a page written in Markdown.
function examplesHtml(page: string, stack: DemoStack | 'angular'): string {
  return `<ui-example-page page="${page}" stack="${stack}"></ui-example-page>`;
}

// The cockpit's navigation: a page's id is the first segment of its hash (`#inputs`).
const ITEMS: readonly NavTreeItem[] = constant([
  ...COMPONENT_PAGES,
  ...GUIDE_PAGES,
  ...APP_PAGES,
].map(({ id, title, group, description }) => ({
  id,
  label: title,
  href: `#${id}`,
  icon: PAGE_ICONS[id],
  group,
  description,
})));

// The page's settings, each a section of radio items in the menu of the top bar's settings action; the first choice
// is the start.
const SETTINGS = constant([
  {
    key: 'language',
    label: 'Language',
    choices: [{ value: 'en-US', label: 'English' }, { value: 'de-DE', label: 'Deutsch' }],
  },
  {
    key: 'scheme',
    label: 'Color scheme',
    choices: [{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, {
      value: 'dark',
      label: 'Dark',
    }],
  },
  {
    key: 'theme',
    label: 'Theme',
    choices: [{ value: 'default', label: 'Default' }, { value: 'round', label: 'Round' }],
  },
  {
    key: 'messages',
    label: 'Field messages',
    choices: [{ value: 'overlay', label: 'Below the field' }, { value: 'inline', label: 'In the flow' }],
  },
]);

// The accent colors, the menu of the top bar's accent action (their colors: `demo.css`, by `data-accent`); the start
// is violet.
const ACCENTS = constant([
  { value: 'blue', label: 'Blue' },
  { value: 'indigo', label: 'Indigo' },
  { value: 'violet', label: 'Violet' },
  { value: 'grape', label: 'Grape' },
  { value: 'pink', label: 'Pink' },
  { value: 'red', label: 'Red' },
  { value: 'orange', label: 'Orange' },
  { value: 'teal', label: 'Teal' },
  { value: 'green', label: 'Green' },
  { value: 'cyan', label: 'Cyan' },
]);

// The chosen value of each setting.
type DemoSettings = Record<(typeof SETTINGS)[number]['key'] | 'accent', string>;

// The key of the settings in the browser's `localStorage`: the user's own preferences, kept across visits (not in the
// URL, unlike the stack: a link does not carry them).
const SETTINGS_KEY = 'picoui-demo-settings';

// The settings saved last; a missing or unknown value is the setting's start.
function loadSettings(): DemoSettings {
  let saved: Partial<Record<string, unknown>> = {};

  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');

    if (typeof parsed === 'object' && parsed !== null) {
      saved = parsed as Partial<Record<string, unknown>>;
    }
  } catch {
    // Unreadable or no storage: the starts.
  }

  const pick = (key: string, choices: readonly { value: string }[], start: string): string => {
    const value = saved[key];

    return choices.some((choice) => choice.value === value) ? (value as string) : start;
  };

  const settings = Object.fromEntries(
    SETTINGS.map(({ key, choices }) => [key, pick(key, choices, choices[0].value)]),
  ) as Omit<DemoSettings, 'accent'>;

  return { ...settings, accent: pick('accent', ACCENTS, 'violet') };
}

function saveSettings(settings: DemoSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // No storage: the choice holds for this visit.
  }
}

// The frame: the page's provider around the cockpit.
const HTML = `
  <ui-app-root>
    <ui-cockpit nav="top" start-page headline="pico:ui" subheadline="Components Demo"></ui-cockpit>
  </ui-app-root>
`;

// The whole demo, as a light DOM custom element without attributes that fills the window: this package's cockpit
// around a page per component. Exported and not registered: the page registers it under a tag name of its choice.
//
// - The hash names the page (`#inputs`; none: the cockpit's start page), then what is chosen on it (`demo-page.ts`:
//   its side and the side's part, `#inputs/textarea`, `#inputs/api`). The stack is the query's (`?stack=react`,
//   `stack.ts`), chosen in the top bar.
// - A page is made when it is shown first, and stays: what was typed on it is still there after a visit elsewhere.
// - The pages made are the cockpit's open items (`open`): a task each in its taskbar. Closing one (`close`) removes
//   the page, with what was typed on it; closing the shown one shows the one used before it, else the start page.
class UiDemo extends HTMLElement {
  // The open pages by their ids, in the order they were opened.
  readonly #pages = new Map<string, OpenPage>();
  // The ids of the open pages in the order they were shown last, the latest at the end.
  #used: string[] = [];
  #cleanups: (() => void)[] = [];

  connectedCallback(): void {
    for (const [tag, demoClass] of Object.entries(demoClasses)) {
      if (customElements.get(tag) === undefined) {
        customElements.define(tag, class extends demoClass {});
      }
    }

    this.classList.add('ui-demo');
    this.innerHTML = HTML;

    const provider = this.querySelector<AppRootElement>('ui-app-root')!;
    const cockpit = this.querySelector<CockpitElement>('ui-cockpit')!;

    provider.i18n = demoI18nAdapter;
    cockpit.items = ITEMS;

    // The demo's stack, in the top bar: shown with a component's page (not the start page, not a guide, not an app).
    const stackSwitch = createStackSwitch();

    cockpit.append(stackSwitch);
    this.#cleanups.push(onStackChange(() => {
      stackSwitch.value = currentStack();
    }));
    cockpit.groups = Object.entries(GROUP_ICONS).map(([name, icon]) => ({ name, icon }));

    // The language and the color scheme are the page's (`<html>`), the theme the page's provider's: so every page of
    // the demo follows, also the dialogs and the React roots. The menu's state is the demo's:
    // new items for each choice.
    const applySettings = (settings: DemoSettings): void => {
      // Only a new language: setting the same one again would still report a change to the demo's adapter (it
      // observes the attribute), and a menu button makes its menu anew for a change of the language.
      if (document.documentElement.lang !== settings.language) {
        document.documentElement.lang = settings.language;
      }

      document.documentElement.dataset['scheme'] = settings.scheme;
      // The accent is the page's token (`--ui-color-accent`), which the default theme reads: no new theme.
      document.documentElement.dataset['accent'] = settings.accent;
      provider.theme = (THEMES as Record<string, UiTheme>)[`${settings.theme}/${settings.messages}`] ?? null;

      const radioItems = (key: keyof DemoSettings, choices: readonly { value: string; label: string }[]) =>
        choices.map((choice) => ({
          label: choice.label,
          kind: 'radio' as const,
          checked: settings[key] === choice.value,
          onSelect: () => {
            const chosen = { ...settings, [key]: choice.value };

            saveSettings(chosen);
            applySettings(chosen);
          },
        }));

      const menu = SETTINGS.map(({ key, label, choices }) => ({ label, items: radioItems(key, choices) }));

      cockpit.actions = [
        { id: 'accent', label: 'Accent color', icon: icons.palette, menu: radioItems('accent', ACCENTS), pinned: true },
        { id: 'settings', label: 'Settings', icon: icons.settings, menu, pinned: true },
      ];
    };

    applySettings(loadSettings());

    // The page of the hash; `fromHash`: the hash also says what is chosen on it (a load, back and forward), else the
    // page keeps its choice.
    const route = (fromHash: boolean): void => {
      const [id = '', ...segments] = location.hash.slice(1).split('/');
      const item = ITEMS.find((each) => each.id === id);
      const page = item === undefined ? undefined : this.#pages.get(id) ?? this.#createPage(cockpit, item);

      for (const each of this.#pages.values()) {
        each.element.hidden = each !== page;
      }

      cockpit.active = item?.id ?? '';
      cockpit.open = [...this.#pages.keys()];
      stackSwitch.hidden = page === undefined || [...GUIDE_PAGES, ...APP_PAGES].some((each) => each.id === id);

      if (item !== undefined) {
        this.#used = [...this.#used.filter((each) => each !== id), id];
      }

      if (page !== undefined && fromHash) {
        page.page.choose(segments);
      } else if (page !== undefined && location.hash !== page.page.hash()) {
        history.replaceState(null, '', `${location.pathname}${location.search}${page.page.hash()}`);
      }
    };

    const onPopState = (): void => route(true);

    // The page of an item, shown by the cockpit's own choice (a new entry of the history); `''`: the start page.
    const show = (id: string): void => {
      history.pushState(null, '', id === '' ? `${location.pathname}${location.search}` : `#${id}`);
      route(false);
    };

    // A task's close button: the page goes, with what was typed on it. The shown one: the one used before it comes,
    // else the start page.
    cockpit.addEventListener('close', (event) => {
      if (event.target !== cockpit) {
        return;
      }

      const { id } = (event as CustomEvent<CockpitCloseDetail>).detail;

      this.#pages.get(id)?.close();
      this.#pages.delete(id);
      this.#used = this.#used.filter((each) => each !== id);

      if (cockpit.active === id) {
        show(this.#used.at(-1) ?? '');
      } else {
        cockpit.open = [...this.#pages.keys()];
      }
    });

    // The cockpit's own choices only: the examples inside it (the nav tree's, the top bar's, the cockpit's) fire
    // `navigate` too, and it bubbles.
    cockpit.addEventListener('navigate', (event) => {
      if (event.target !== cockpit) {
        return;
      }

      const { id } = (event as CustomEvent<NavTreeNavigateDetail>).detail;

      event.preventDefault();
      show(id);
    });

    window.addEventListener('popstate', onPopState);
    this.#cleanups.push(() => window.removeEventListener('popstate', onPopState));
    route(true);
  }

  disconnectedCallback(): void {
    for (const cleanup of this.#cleanups) {
      cleanup();
    }

    for (const page of this.#pages.values()) {
      page.close();
    }

    this.#cleanups = [];
    this.#used = [];
    this.#pages.clear();
  }

  #createPage(cockpit: CockpitElement, item: NavTreeItem): OpenPage {
    const app = APP_PAGES.find((each) => each.id === item.id);

    if (app !== undefined) {
      return this.#createAppPage(cockpit, app);
    }

    const guide = GUIDE_PAGES.find((each) => each.id === item.id);

    if (guide !== undefined) {
      return this.#createGuidePage(cockpit, item, guide);
    }

    const page = createDemoPage({
      id: item.id,
      title: item.label,
      ...(item.icon === undefined ? {} : { icon: item.icon }),
      vanilla: examplesHtml(item.id, 'vanilla'),
      components: {
        react: hasExamples(item.id, 'react') ? examplesHtml(item.id, 'react') : noComponentHtml('React'),
        vue: hasExamples(item.id, 'vue') ? examplesHtml(item.id, 'vue') : noComponentHtml('Vue'),
      },
      api: `<ui-api-reference page="${item.id}"></ui-api-reference>`,
    });

    return this.#open(cockpit, item.id, page);
  }

  #createGuidePage(cockpit: CockpitElement, item: NavTreeItem, guide: (typeof GUIDE_PAGES)[number]): OpenPage {
    const page = createDemoPage({
      id: item.id,
      title: item.label,
      ...(item.icon === undefined ? {} : { icon: item.icon }),
      vanilla: examplesHtml(guide.id, guide.stack),
    });

    return this.#open(cockpit, item.id, page);
  }

  #open(cockpit: CockpitElement, id: string, page: DemoPage): OpenPage {
    const open: OpenPage = {
      element: page.element,
      page,
      close: () => {
        page.destroy();
        page.element.remove();
      },
    };

    cockpit.append(page.element);
    this.#pages.set(id, open);

    return open;
  }

  // An app's page: only its element, as high as the cockpit's content. The hash after the page's id is the app's own
  // (it mirrors its routes there, and reads them from it), so the page neither chooses from it nor changes it.
  #createAppPage(cockpit: CockpitElement, app: (typeof APP_PAGES)[number]): OpenPage {
    const element = document.createElement('section');

    element.className = 'ui-demo__app';
    // The app writes its route into the hash when this element is shown again.
    element.dataset['hashSegment'] = app.id;
    element.append(document.createElement(app.tag));
    cockpit.append(element);

    const open: OpenPage = {
      element,
      page: { choose: () => {}, hash: () => location.hash },
      close: () => element.remove(),
    };

    this.#pages.set(app.id, open);

    return open;
  }
}

// An open page of the demo: its element in the cockpit, what is chosen on it (`choose`, `hash`), and what closes
// it.
type OpenPage = {
  element: HTMLElement;
  page: Pick<DemoPage, 'choose' | 'hash'>;
  close: () => void;
};

// The switch of the demo's stack (`stack.ts`), for the cockpit's top bar (its slot `end`): this package's radio group,
// segmented.
function createStackSwitch(): RadioGroupElement {
  const group = document.createElement('ui-radio-group') as RadioGroupElement;

  group.slot = 'end';
  group.className = 'ui-demo__stack';
  group.setAttribute('appearance', 'segmented');
  group.setAttribute('aria-label', 'The stack');
  group.options = [
    { value: 'vanilla', label: 'Web Components' },
    { value: 'react', label: 'React' },
    { value: 'vue', label: 'Vue' },
  ];
  group.value = currentStack();
  group.addEventListener('change', () => chooseStack(stackOf(group.value)));

  return group;
}
