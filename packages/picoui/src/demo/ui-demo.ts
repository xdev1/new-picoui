import { constant } from '../main/components/shared/utils.js';
import type {
  AppRootElement,
  CockpitCloseDetail,
  CockpitElement,
  ErrorPlacement,
  NavTreeItem,
  NavTreeNavigateDetail,
  RadioGroupElement,
  UiTheme,
} from '../main/index.js';
import { createFluentTheme, createMantineTheme, createUiTheme } from '../main/themes/index.js';
// Every element under the design language's prefix (`<ui-text-field>`, …).
import '../main/ui/index.js';

import { ApiReference } from './api/api-reference.js';
import type { DemoStack } from './stack.js';
import { chooseStack, currentStack, onStackChange, stackOf } from './stack.js';
import './demo.css';
import './themes.css';

import type { DemoApp } from './demo-apps.js';
import { demoApps } from './demo-apps.js';
import type { DemoPage } from './demo-page.js';
import { createDemoPage } from './demo-page.js';
import { createHome, HOME_ID } from './home/home.js';
import { icons } from './icons.js';
import { GROUP_ICONS, PAGE_ICONS } from './page-icons.js';
import { ExamplePage, hasExamples, overviewHtml, runOverviewDemos } from './react/example-page.js';

export { UiDemo };

// The themes of the settings: the package's. Each starts with an accent: of Fluent UI and Mantine "Blue", which is their own
// one; the user may choose another one then.
const THEMES = constant({
  default: { create: createUiTheme, accent: 'violet' },
  fluent: { create: createFluentTheme, accent: 'blue' },
  mantine: { create: createMantineTheme, accent: 'blue' },
});

// The design language's tokens the demo's frame is drawn with, and the theme's key each has its value from.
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
  'font-size-xs': 'smallFontSize',
  'font-size-sm': 'fontSize',
  'font-size-md': 'largeFontSize',
});

// Gives the page the look of the settings, and returns the theme for its provider: the tokens get the theme's values, so
// the frame and the elements have one source. The default theme reads the tokens itself: none is set then. An accent
// other than the theme's own is the token of `demo.css` (by `data-accent`), with the default theme's text on it.
function applyTheme(settings: DemoSettings): UiTheme {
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
    id: 'layout',
    title: 'Layout',
    group: 'Layout',
    description: 'Stack, cluster, flank, grid and center',
  },
  {
    id: 'typography',
    title: 'Typography',
    group: 'Layout',
    description: 'Headings and texts in the theme\'s sizes',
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
    description: 'The calendar of the date field, always shown',
  },
  {
    id: 'file-upload',
    title: 'File upload',
    group: 'Data',
    description: 'A dropzone with the list of its files',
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

// The playgrounds of the pages' overviews: a page with a file `overview.ts` in its folder
// (`src/demo/<page>/overview.ts`) has one, at the mark in its overview's text. The file exports the playground's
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
const demoClasses: Readonly<Record<string, CustomElementConstructor>> = {
  'ui-api-reference': ApiReference,
  'ui-example-page': ExamplePage,
};

// A stack's side of a page written in Markdown.
function examplesHtml(page: string, stack: DemoStack): string {
  return `<ui-example-page page="${page}" stack="${stack}"></ui-example-page>`;
}

// The cockpit's navigation: a page's id is the first segment of its hash (`#inputs`).
const ITEMS: readonly NavTreeItem[] = constant([
  ...COMPONENT_PAGES.map((page) => ({ ...page, icon: PAGE_ICONS[page.id] })),
  ...demoApps.map((app) => ({ ...app, group: 'Demo apps' })),
].map(({ id, title, group, description, icon }) => ({
  id,
  label: title,
  href: `#${id}`,
  icon,
  group,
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
    <ui-cockpit nav="top" start-page headline="pico:ui" subheadline="Components"></ui-cockpit>
  </ui-app-root>
`;

// The whole demo, as a light DOM custom element without attributes that fills the window: this package's cockpit
// around a page per component. Exported and not registered: the page registers it under a tag name of its choice.
//
// - The hash names the page (`#inputs`; none, or `#home/…`: the cockpit's start page, the demo's home), then what is chosen on it (`demo-page.ts`:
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

    cockpit.items = ITEMS;

    // The cockpit's start page is the demo's own: its home (`home/home.ts`).
    const home = createHome(ITEMS, (id) => show(id));

    cockpit.append(home.element);

    // The demo's stack, in the top bar: shown with a component's page (not the start page, not an app).
    const stackSwitch = createStackSwitch();

    cockpit.append(stackSwitch);
    this.#cleanups.push(onStackChange(() => {
      stackSwitch.value = currentStack();
    }));
    cockpit.groups = Object.entries(GROUP_ICONS).map(([name, icon]) => ({ name, icon }));

    // The color scheme is the page's (`<html>`), the theme the page's provider's: so every page of
    // the demo follows, also the dialogs and the React roots. The menu's state is the demo's:
    // new items for each choice.
    const applySettings = (settings: DemoSettings): void => {
      document.documentElement.dataset['scheme'] = settings.scheme;
      provider.theme = applyTheme(settings);

      const radioItems = (key: keyof DemoSettings, choices: readonly { value: string; label: string }[]) =>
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
      const page = item === undefined ? undefined : this.#pages.get(id) ?? this.#createPage(cockpit, item);

      for (const each of this.#pages.values()) {
        each.element.hidden = each !== page;
      }

      cockpit.active = item?.id ?? '';
      cockpit.open = [...this.#pages.keys()];
      stackSwitch.hidden = page === undefined || demoApps.some((each) => each.id === id);

      if (item !== undefined) {
        this.#used = [...this.#used.filter((each) => each !== id), id];
      }

      if (page === undefined) {
        home.choose(id === HOME_ID ? segments[0] ?? '' : '');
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
    const app = demoApps.find((each) => each.id === item.id);

    if (app !== undefined) {
      return this.#createAppPage(cockpit, app);
    }

    const overview = overviewHtml(item.id);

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
      ...(overview === undefined ? {} : { overview }),
    });

    runOverviewDemos(item.id, page.side('overview'));

    // The overview's playground comes once it is loaded.
    const loadPlayground = playgroundOf(item.id);
    const playground = page.side('overview').querySelector<HTMLElement>('.ui-demo__playground');

    if (loadPlayground !== undefined && playground !== null) {
      void showElement(loadPlayground, `ui-${item.id}-overview`, playground);
    }

    const open: OpenPage = {
      element: page.element,
      page,
      close: () => {
        page.destroy();
        page.element.remove();
      },
    };

    cockpit.append(page.element);
    this.#pages.set(item.id, open);

    return open;
  }

  // The page of an app: only its element, once it is loaded, as high as the cockpit's content. The hash after the page's id is the app's own
  // (it mirrors its routes there, and reads them from it), so the page neither chooses from it nor changes it.
  #createAppPage(cockpit: CockpitElement, app: DemoApp): OpenPage {
    const element = document.createElement('section');

    element.className = 'ui-demo__app';
    // The app writes its route into the hash when this element is shown again.
    element.dataset['hashSegment'] = app.id;
    cockpit.append(element);
    void showElement(app.load, `ui-${app.id}-demo`, element);

    const open: OpenPage = {
      element,
      page: { choose: () => {}, hash: () => location.hash },
      close: () => element.remove(),
    };

    this.#pages.set(app.id, open);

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
