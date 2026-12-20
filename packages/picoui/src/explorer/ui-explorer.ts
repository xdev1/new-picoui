import { version } from '../../package.json';
import { matchesWords, searchWords } from '../main/components/shared/search.js';
import { constant } from '../main/components/shared/utils.js';
import type {
  AppRootElement,
  CockpitElement,
  ErrorPlacement,
  NavTreeItem,
  NavTreeNavigateDetail,
  QuickSearchElement,
  QuickSearchItem,
  RadioGroupElement,
  UiTheme,
} from '../main/index.js';
import { createFluentTheme, createMantineTheme, createUiTheme } from '../main/themes/index.js';
// Every element under the design language's prefix (`<ui-text-field>`, …).
import '../main/ui/index.js';

import { ApiReference } from './api/api-reference.js';
import type { ExplorerStack } from './stack.js';
import { chooseStack, currentStack, onStackChange, stackOf } from './stack.js';
import './explorer.css';

import { examplePages } from '../../.generated/examples/pages.js';
import { decisionsHtml } from './decisions.js';
import type { DemoApp } from './demo-apps.js';
import { demoApps } from './demo-apps.js';
import type { ExplorerPage } from './explorer-page.js';
import { createExplorerPage } from './explorer-page.js';
import { createHome, HOME_ID, homeLinks } from './home/home.js';
import { icons } from './icons.js';
import { FOLDER_ICONS, GROUP_ICONS, PAGE_ICONS } from './page-icons.js';
import { ExamplePage, hasExamples, overviewHtml, runOverviewDemos } from './react/example-page.js';

export { UiExplorer };

// The themes of the settings: the package's. Each starts with an accent: of Fluent UI and Mantine "Blue", which is their own
// one; the user may choose another one then.
const THEMES = constant({
  default: { create: createUiTheme, accent: 'violet' },
  fluent: { create: createFluentTheme, accent: 'blue' },
  mantine: { create: createMantineTheme, accent: 'blue' },
});

// The design language's tokens the explorer's frame is drawn with, and the theme's key each has its value from.
const FRAME_TOKENS: Readonly<Record<string, keyof UiTheme>> = constant({
  'color-text': 'textColor',
  'color-muted': 'mutedTextColor',
  'color-background': 'backgroundColor',
  'color-field': 'fieldBackgroundColor',
  'color-field-text': 'fieldTextColor',
  'color-border': 'borderColor',
  'color-divider': 'dividerColor',
  'color-hover': 'hoverBackgroundColor',
  'color-active': 'activeBackgroundColor',
  'color-subtle': 'highlightBackgroundColor',
  'color-accent': 'accentColor',
  'color-on-accent': 'accentTextColor',
  'color-danger': 'dangerColor',
  'radius-sm': 'borderRadius',
  'radius-md': 'buttonBorderRadius',
  'radius-lg': 'popupBorderRadius',
  'shadow-md': 'popupBoxShadow',
  'font-sans': 'fontFamily',
  'font-size-xs': 'smallFontSize',
  'font-size-sm': 'fontSize',
  'font-size-md': 'largeFontSize',
});

// Gives the page the look of the settings, and returns the theme for its provider: the tokens get the theme's values, so
// the frame and the elements have one source. The default theme reads the tokens itself: none is set then. An accent
// other than the theme's own is the token of `explorer.css` (by `data-accent`), with the default theme's text on it.
function applyTheme(settings: ExplorerSettings): UiTheme {
  const root = document.documentElement;
  const { create, accent } = THEMES[settings.theme as keyof typeof THEMES];
  const errorPlacement = settings.messages as ErrorPlacement;
  const { accentColor, accentTextColor } = createUiTheme();

  const isDefault = settings.theme === 'default';
  const hasOwnAccent = settings.accent === accent;
  const theme = create({ errorPlacement, ...(hasOwnAccent ? {} : { accentColor, accentTextColor }) });

  root.dataset['theme'] = settings.theme;
  root.dataset['accent'] = settings.accent;

  for (const [token, key] of Object.entries(FRAME_TOKENS)) {
    const isPageToken = isDefault || (!hasOwnAccent && (key === 'accentColor' || key === 'accentTextColor'));

    // A token that had its value from itself would have none.
    root.style.setProperty(`--ui-${token}`, isPageToken ? null : theme[key]);
  }

  return theme;
}

// The pages of the components, each written in Markdown (`src/explorer/**/<id>.md`): the group "Components", in the
// folders' order.
const COMPONENT_PAGES = constant([
  {
    id: 'inputs',
    title: 'Inputs',
    folder: 'Forms',
    description: 'The text, textarea, email, password and number fields',
  },
  {
    id: 'choices',
    title: 'Choices',
    folder: 'Forms',
    description: 'The select, combo and autocomplete fields',
  },
  {
    id: 'date-field',
    title: 'Date field',
    folder: 'Forms',
    description: 'A field for every mode of the date picker',
  },
  {
    id: 'date-picker',
    title: 'Date picker',
    folder: 'Forms',
    description: 'The calendar of the date field, always shown',
  },
  {
    id: 'checkbox',
    title: 'Checkbox',
    folder: 'Forms',
    description: 'One box with its label',
  },
  {
    id: 'switch',
    title: 'Switch',
    folder: 'Forms',
    description: 'The checkbox as a switch',
  },
  {
    id: 'checkbox-group',
    title: 'Checkbox group',
    folder: 'Forms',
    description: 'A checkbox per option',
  },
  {
    id: 'radio-group',
    title: 'Radio group',
    folder: 'Forms',
    description: 'A radio button per option, also segmented',
  },
  {
    id: 'file-upload',
    title: 'File upload',
    folder: 'Forms',
    description: 'A dropzone with the list of its files',
  },
  {
    id: 'form-layout',
    title: 'Form layout',
    folder: 'Forms',
    description: 'Labels above or aside, and form sections',
  },
  {
    id: 'buttons',
    title: 'Buttons',
    folder: 'Actions',
    description: 'The button in its variants and sizes',
  },
  {
    id: 'menus',
    title: 'Menus',
    folder: 'Actions',
    description: 'Menu buttons, submenus, item menus, a context menu',
  },
  {
    id: 'popover',
    title: 'Popover',
    folder: 'Actions',
    description: 'Content of the app at a button, opened by a click',
  },
  {
    id: 'data-table',
    title: 'Data table',
    folder: 'Data',
    description: 'Paging, filters, actions, editing, groups',
  },
  {
    id: 'tree-view',
    title: 'Tree view',
    folder: 'Data',
    description: 'A tree of nodes of any depth, one of them selected',
  },
  {
    id: 'description-list',
    title: 'Description list',
    folder: 'Data',
    description: 'Labels with their values, e.g. a record\'s fields',
  },
  {
    id: 'badge',
    title: 'Badge',
    folder: 'Data',
    description: 'A short text in a pill, e.g. a status',
  },
  {
    id: 'status-view',
    title: 'Status view',
    folder: 'Data',
    description: 'Why there is nothing to show: empty, not found, an error',
  },
  {
    id: 'tabs',
    title: 'Tabs',
    folder: 'Navigation',
    description: 'A row or a column of tabs with their panels',
  },
  {
    id: 'nav-tree',
    title: 'Nav tree',
    folder: 'Navigation',
    description: 'The navigation of a sidebar: groups, folders, items',
  },
  {
    id: 'top-bar',
    title: 'Top bar',
    folder: 'Navigation',
    description: 'The same navigation as one dark line',
  },
  {
    id: 'page-header',
    title: 'Page header',
    folder: 'Navigation',
    description: 'A page\'s title with its badges, subtitle and actions',
  },
  {
    id: 'breadcrumb',
    title: 'Breadcrumb',
    folder: 'Navigation',
    description: 'The way to the current page, each page above it a step back',
  },
  {
    id: 'link',
    title: 'Link',
    folder: 'Navigation',
    description: 'A link in a text, to a page of the app or another site',
  },
  {
    id: 'quick-search',
    title: 'Quick search',
    folder: 'Navigation',
    description: 'A dialog that finds pages, records and commands by a typed text, opened by a key',
  },
  {
    id: 'dialogs',
    title: 'Dialogs',
    folder: 'Feedback',
    description: 'Messages, questions, forms and progress as promises',
  },
  {
    id: 'toasts',
    title: 'Toasts',
    folder: 'Feedback',
    description: 'Short notes that go by themselves',
  },
  {
    id: 'alert',
    title: 'Alert',
    folder: 'Feedback',
    description: 'A message in the page, or a banner above an app',
  },
  {
    id: 'tooltip',
    title: 'Tooltip',
    folder: 'Feedback',
    description: 'A short text about a button, on hover and focus',
  },
  {
    id: 'cockpit',
    title: 'Cockpit',
    folder: 'App',
    description: 'The frame of an app, like the one around this explorer',
  },
  {
    id: 'app-frame',
    title: 'App frame',
    folder: 'App',
    description: 'The header of an app: its modules as tabs, the breadcrumb',
  },
  {
    id: 'login',
    title: 'Login',
    folder: 'App',
    description: 'The login screen around the app\'s form',
  },
  {
    id: 'layout',
    title: 'Layout',
    folder: 'Layout',
    description: 'Stack, cluster, flank, grid and center',
  },
  {
    id: 'card',
    title: 'Card',
    folder: 'Layout',
    description: 'A surface with a frame, a heading, actions and a footer',
  },
  {
    id: 'typography',
    title: 'Typography',
    folder: 'Layout',
    description: 'Headings and texts in the theme\'s sizes',
  },
]);

// The pages' playgrounds: a page with a file `overview.ts` in its folder (`src/explorer/<page>/overview.ts`) has one, at
// the mark in its overview's text, else on a side of its own ("Playground"). The file exports the playground's
// element as `PageOverview` (a light DOM custom element, not registered), which is loaded when the page is opened.
// Written once, on the custom elements: the same for every stack, and its source is not shown.
const playgrounds = import.meta.glob<CustomElementConstructor>('./*/overview.ts', { import: 'PageOverview' });

const playgroundOf = (page: string) => playgrounds[`./${page}/overview.ts`];

// The side of a framework (`React`, `Vue`) for a component that has none there yet.
function noComponentHtml(framework: string): string {
  return `
    <ui-status-view kind="empty" heading="No ${framework} component yet"
      message="This element has no ${framework} component of its own so far. Until then, ${framework} renders the custom element itself.">
    </ui-status-view>
  `;
}

// The classes of the pages' elements by their tags; each is registered as a subclass.
const explorerClasses: Readonly<Record<string, CustomElementConstructor>> = {
  'ui-api-reference': ApiReference,
  'ui-example-page': ExamplePage,
};

// A stack's side of a page written in Markdown.
function examplesHtml(page: string, stack: ExplorerStack): string {
  return `<ui-example-page page="${page}" stack="${stack}"></ui-example-page>`;
}

// The group of the components' pages.
const COMPONENTS_GROUP = 'Components';

// The cockpit's navigation: a page's id is the first segment of its hash (`#inputs`).
const ITEMS: readonly NavTreeItem[] = constant([
  ...COMPONENT_PAGES.map((page) => ({ ...page, group: COMPONENTS_GROUP, icon: PAGE_ICONS[page.id] })),
  ...demoApps.map((app) => ({ ...app, group: 'Demo apps', folder: undefined })),
].map(({ id, title, group, folder, description, icon }) => ({
  id,
  label: title,
  href: `#${id}`,
  icon,
  group,
  ...(folder === undefined ? {} : { folder }),
  description,
})));

// The page's settings, each a section of radio items in the menu of the top bar's settings action; the first choice
// is the start.
const SETTINGS = constant([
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
    choices: [
      { value: 'default', label: 'Default' },
      { value: 'fluent', label: 'Fluent UI style' },
      { value: 'mantine', label: 'Mantine style' },
    ],
  },
  {
    key: 'messages',
    label: 'Field messages',
    choices: [{ value: 'overlay', label: 'Below the field' }, { value: 'inline', label: 'In the flow' }],
  },
]);

// The accent colors, the menu of the top bar's accent action (their colors: `explorer.css`, by `data-accent`); the start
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
type ExplorerSettings = Record<(typeof SETTINGS)[number]['key'] | 'accent', string>;

// The key of the settings in the browser's `localStorage`: the user's own preferences, kept across visits (not in the
// URL, unlike the stack: a link does not carry them).
const SETTINGS_KEY = 'picoui-explorer-settings';

// The settings saved last; a missing or unknown value is the setting's start.
function loadSettings(): ExplorerSettings {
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
  ) as Omit<ExplorerSettings, 'accent'>;

  return { ...settings, accent: pick('accent', ACCENTS, 'violet') };
}

function saveSettings(settings: ExplorerSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // No storage: the choice holds for this visit.
  }
}

// The quick search's entries, shown also while nothing is typed: the home's modules, then every page under its folder
// (an app under "Demo apps").
const SEARCH_ITEMS: readonly QuickSearchItem[] = constant([
  ...homeLinks.map((link) => ({ ...link, id: `home:${link.id}`, icon: icons.home, group: 'Home' })),
  ...ITEMS.map(({ folder, group, ...item }) => ({ ...item, group: folder ?? group })),
]);

// The entries the user chose last in the quick search (their ids, the newest first), kept across visits like the
// settings, under a key of their own; and how many of them it shows.
const RECENT_KEY = 'picoui-explorer-recent';
const RECENT_COUNT = 5;

function loadRecent(): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');

    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string').slice(0, RECENT_COUNT) : [];
  } catch {
    // Unreadable or no storage: none.
    return [];
  }
}

function saveRecent(recent: readonly string[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    // No storage: they hold for this visit.
  }
}

// Its entries only for a typed text: every example of every page, by its name and its page's.
const SEARCH_EXAMPLES: readonly QuickSearchItem[] = constant(
  COMPONENT_PAGES.flatMap((page) =>
    (examplePages[page.id] ?? []).flatMap((block) =>
      block.kind === 'view'
        ? [{
          id: `${page.id}/${block.id}`,
          label: block.label,
          description: page.title,
          icon: PAGE_ICONS[page.id],
          group: 'Examples',
          href: `#${page.id}/${block.id}`,
        }]
        : []
    )
  ),
);

// The frame: the page's provider around the quick search and the cockpit. The quick search is the first on the page:
// its shortcut is the explorer's, also on a page whose examples have quick searches of their own.
const HTML = `
  <ui-app-root>
    <ui-quick-search appearance="dark" placeholder="Search components, examples and pages"></ui-quick-search>
    <ui-cockpit nav="top" start-page headline="pico:ui" subheadline="Explorer"></ui-cockpit>
  </ui-app-root>
`;

// The whole explorer, as a light DOM custom element without attributes that fills the window: this package's cockpit
// around a page per component. Exported and not registered: the page registers it under a tag name of its choice.
//
// - The hash names the page (`#inputs`; none, or `#home/…`: the cockpit's start page, the explorer's home), then what is chosen on it (`explorer-page.ts`:
//   its side and the side's part, `#inputs/textarea`, `#inputs/api`). The stack is the query's (`?stack=react`,
//   `stack.ts`), chosen in the top bar.
// - One page at a time: a page is made when it is shown, and closed when another one or the start page is, with what
//   was typed on it. So the cockpit has no open items, and no taskbar.
class UiExplorer extends HTMLElement {
  // The page shown, with its id; none: the start page.
  #shown: { id: string; page: OpenPage } | undefined;
  #cleanups: (() => void)[] = [];

  connectedCallback(): void {
    for (const [tag, explorerClass] of Object.entries(explorerClasses)) {
      if (customElements.get(tag) === undefined) {
        customElements.define(tag, class extends explorerClass {});
      }
    }

    this.classList.add('ui-explorer');
    this.innerHTML = HTML;

    const provider = this.querySelector<AppRootElement>('ui-app-root')!;
    const cockpit = this.querySelector<CockpitElement>('ui-cockpit')!;

    const search = this.querySelector<QuickSearchElement>('ui-quick-search')!;

    cockpit.items = ITEMS;

    // The quick search: an entry's `href` is its hash, which the element opens itself, and the router follows.
    search.items = SEARCH_ITEMS;
    search.load = (query) => {
      const words = searchWords(query);

      return SEARCH_EXAMPLES.filter((example) => matchesWords(words, [example.label, example.description]));
    };

    // It hangs from the top bar, dark like that one's menus: over what the cockpit shows below its bar (the home or
    // a page: the explorer's own elements, of which one shows), found when it opens.
    search.addEventListener('toggle', () => {
      if (search.open) {
        search.anchor = [...cockpit.children].find((child) => child.slot !== 'end' && child.checkVisibility()) ?? null;
      }
    });

    // What the user chose last is on top while nothing is typed. Only its own entries: an example is found by a text.
    search.recent = loadRecent();
    search.addEventListener('select', (event) => {
      const { id } = event.detail;

      if (SEARCH_ITEMS.some((item) => item.id === id)) {
        search.recent = [id, ...search.recent.filter((each) => each !== id)].slice(0, RECENT_COUNT);
        saveRecent(search.recent);
      }
    });

    // The cockpit's start page is the explorer's own: its home (`home/home.ts`).
    const home = createHome(ITEMS, (id) => show(id));

    cockpit.append(home.element);

    // The explorer's stack, in the top bar: shown with a component's page (not the start page, not an app).
    const stackSwitch = createStackSwitch();

    // The package's version at the bar's end, before the stack switch.
    const versionText = document.createElement('span');

    versionText.slot = 'end';
    versionText.className = 'ui-explorer__version';
    versionText.textContent = version;

    cockpit.append(versionText, stackSwitch);
    this.#cleanups.push(onStackChange(() => {
      stackSwitch.value = currentStack();
    }));
    cockpit.groups = Object.entries(GROUP_ICONS).map(([name, icon]) => ({ name, icon }));
    cockpit.folders = Object.entries(FOLDER_ICONS).map(([name, icon]) => ({ name, group: COMPONENTS_GROUP, icon }));

    // The color scheme is the page's (`<html>`), the theme the page's provider's: so every page of
    // the explorer follows, also the dialogs and the React roots. The menu's state is the explorer's:
    // new items for each choice.
    const applySettings = (settings: ExplorerSettings): void => {
      document.documentElement.dataset['scheme'] = settings.scheme;
      provider.theme = applyTheme(settings);

      const radioItems = (key: keyof ExplorerSettings, choices: readonly { value: string; label: string }[]) =>
        choices.map((choice) => ({
          label: choice.label,
          kind: 'radio' as const,
          checked: settings[key] === choice.value,
          onSelect: () => {
            const accent = key === 'theme' ? THEMES[choice.value as keyof typeof THEMES].accent : undefined;
            const chosen = { ...settings, ...(accent === undefined ? {} : { accent }), [key]: choice.value };

            saveSettings(chosen);
            applySettings(chosen);
          },
        }));

      const menu = SETTINGS.map(({ key, label, choices }) => ({ label, items: radioItems(key, choices) }));

      cockpit.actions = [
        {
          id: 'search',
          label: `Search (${search.shortcutLabel})`,
          icon: icons.search,
          pinned: true,
          onSelect: () => {
            search.open = true;
          },
        },
        {
          id: 'accent',
          label: 'Accent color',
          icon: icons.palette,
          // One section, for its heading: the menu says what its colors are.
          menu: [{ label: 'Accent color', items: radioItems('accent', ACCENTS) }],
          pinned: true,
        },
        { id: 'settings', label: 'Settings', icon: icons.settings, menu, pinned: true },
      ];
    };

    applySettings(loadSettings());

    // The page of the hash; `fromHash`: the hash also says what is chosen on it (a load, back and forward), else the
    // page keeps its choice.
    const route = (fromHash: boolean): void => {
      const [id = '', ...segments] = location.hash.slice(1).split('/');
      const item = ITEMS.find((each) => each.id === id);

      // Another page, or the start page: the one shown goes.
      if (this.#shown !== undefined && this.#shown.id !== item?.id) {
        this.#shown.page.close();
        this.#shown = undefined;
      }

      if (item !== undefined) {
        this.#shown ??= { id: item.id, page: this.#createPage(cockpit, item) };
      }

      const page = this.#shown?.page;

      cockpit.active = item?.id ?? '';
      stackSwitch.hidden = page === undefined || demoApps.some((each) => each.id === id);

      if (page === undefined) {
        home.choose(id === HOME_ID ? segments[0] ?? '' : '', id === HOME_ID ? segments.slice(1).join('/') : '');
      } else if (fromHash) {
        // Once the cockpit shows the page (reading its shadow root runs its pending render): a section is scrolled
        // to, which needs its layout.
        void customElements.whenDefined(cockpit.localName).then(() => {
          if (cockpit.shadowRoot !== null) {
            page.page.choose(segments);
          }
        });
      } else if (location.hash !== page.page.hash()) {
        history.replaceState(null, '', `${location.pathname}${location.search}${page.page.hash()}`);
      }
    };

    const onPopState = (): void => route(true);

    // The page of an item, shown by the cockpit's own choice (a new entry of the history); `''`: the start page.
    const show = (id: string): void => {
      history.pushState(null, '', id === '' ? `${location.pathname}${location.search}` : `#${id}`);
      route(false);
    };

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

    this.#shown?.page.close();
    this.#shown = undefined;
    this.#cleanups = [];
  }

  #createPage(cockpit: CockpitElement, item: NavTreeItem): OpenPage {
    const app = demoApps.find((each) => each.id === item.id);

    if (app !== undefined) {
      return this.#createAppPage(cockpit, app);
    }

    const overview = overviewHtml(item.id);
    const decisions = decisionsHtml(item.id);
    const loadPlayground = playgroundOf(item.id);

    const page = createExplorerPage({
      id: item.id,
      title: item.label,
      ...(item.icon === undefined ? {} : { icon: item.icon }),
      vanilla: examplesHtml(item.id, 'vanilla'),
      components: {
        react: hasExamples(item.id, 'react') ? examplesHtml(item.id, 'react') : noComponentHtml('React'),
        vue: hasExamples(item.id, 'vue') ? examplesHtml(item.id, 'vue') : noComponentHtml('Vue'),
      },
      api: `<ui-api-reference page="${item.id}"></ui-api-reference>`,
      ...(overview === undefined ? {} : { overview }),
      playground: loadPlayground !== undefined && overview?.includes('ui-explorer__playground') !== true,
      ...(decisions === undefined ? {} : { decisions }),
    });

    runOverviewDemos(item.id, page.side('overview'));

    // The playground comes once it is loaded: in the overview's text, or on its own side.
    const playground = page.element.querySelector<HTMLElement>('.ui-explorer__playground');

    if (loadPlayground !== undefined && playground !== null) {
      void showElement(loadPlayground, `ui-${item.id}-overview`, playground);
    }

    const open: OpenPage = {
      page,
      close: () => {
        page.destroy();
        page.element.remove();
      },
    };

    cockpit.append(page.element);

    return open;
  }

  // The page of an app: only its element, once it is loaded, as high as the cockpit's content. The hash after the page's id is the app's own
  // (it mirrors its routes there, and reads them from it), so the page neither chooses from it nor changes it.
  #createAppPage(cockpit: CockpitElement, app: DemoApp): OpenPage {
    const element = document.createElement('section');

    element.className = 'ui-explorer__app';
    // The app's place in its page, by which it finds the hash's segment that is its own.
    element.dataset['hashSegment'] = app.id;
    cockpit.append(element);
    void showElement(app.load, `ui-${app.id}-demo`, element);

    const open: OpenPage = {
      page: { choose: () => {}, hash: () => location.hash },
      close: () => element.remove(),
    };

    return open;
  }
}

// Loads an element of a page (an app, an overview's playground) and puts it into its place, registered as a subclass under the
// tag.
async function showElement(
  load: () => Promise<CustomElementConstructor>,
  tag: string,
  place: HTMLElement,
): Promise<void> {
  const elementClass = await load();

  if (customElements.get(tag) === undefined) {
    customElements.define(tag, class extends elementClass {});
  }

  place.append(document.createElement(tag));
}

// The explorer's open page: what is chosen on it (`choose`, `hash`), and what closes it.
type OpenPage = {
  page: Pick<ExplorerPage, 'choose' | 'hash'>;
  close: () => void;
};

// The switch of the explorer's stack (`stack.ts`), for the cockpit's top bar (its slot `end`): this package's radio group,
// segmented.
function createStackSwitch(): RadioGroupElement {
  const group = document.createElement('ui-radio-group') as RadioGroupElement;

  group.slot = 'end';
  group.className = 'ui-explorer__stack';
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
