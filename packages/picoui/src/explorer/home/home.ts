import type { AppFrameElement, AppFrameNavigateDetail, NavTreeItem, TextFieldElement } from '../../main/index.js';
import { overviewHtml, runOverviewDemos } from '../react/example-page.js';
import { createDesignTokens } from './design-tokens.js';
import type { FileList } from './file-list.js';
import { homeHero } from './hero.js';
import { licenseHtml } from './license.js';
import { loadStatistics, statisticsHtml } from './statistics.js';
import type { TextsModule } from './texts.js';
import './home.css';

export type { ExplorerHome };
export { createHome, HOME_ID, homeLinks };

// The explorer's home, the cockpit's own start page: this package's app frame (no title: the top bar has the project's name) with a module
// per part: "Introduction" (a text, `home.overview.md`, with the hero of `hero.ts` after its lead),
// "Getting started" (a text, `getting-started.overview.md`), "Components" (every page as a card, by its folder,
// with a filter), "Design tokens" (the theme's keys and values, `design-tokens.ts`; made when it is shown first), "Texts" (every text's default and its message in a language,
// `texts.ts`; loaded when it is shown first), "Testing" (the docs' page `docs/testing.mdx`), "Lit" (a text with live demos,
// `lit.overview.md`; they run when it is shown first), "Specs" (the files of notes and the files that
// declare the package's API, `specs.ts`; loaded when it is shown first), "Statistics" (the project's numbers,
// `statistics.ts`; only what is counted at once while those of `npm run stats` are out of date) and "MIT License" (the package's license and third-party notices,
// `license.ts`). The hash of a module but the first is `#home/<module>`.

// The first segment of the home's hashes: no page has this id.
const HOME_ID = 'home';

// The modules, the first the one the home opens with.
const moduleLabels = {
  introduction: 'Introduction',
  'getting-started': 'Getting started',
  components: 'Components',
  'design-tokens': 'Design tokens',
  texts: 'Texts',
  testing: 'Testing',
  lit: 'Lit',
  specs: 'Specs',
  statistics: 'Statistics',
  license: 'MIT License',
} as const;

// The modules that are always there, as links (the explorer's quick search); the first one's hash is the explorer's own.
const homeLinks = Object.entries(moduleLabels)
  .filter(([id]) => id !== 'statistics')
  .map(([id, label], index) => ({ id, label, href: index === 0 ? '#' : `#${HOME_ID}/${id}` }));

// The overview of the module "Getting started" (`getting-started.overview.md`): no page has this id.
const GETTING_STARTED_ID = 'getting-started';

// The overview of the module "Testing": the docs' page `docs/testing.mdx`, as it is; no page has this id.
const TESTING_ID = 'testing';

// The overview of the module "Lit" (`lit.overview.md`): no page has this id.
const LIT_ID = 'lit';

type HomeModule = keyof typeof moduleLabels;

type ExplorerHome = {
  /** The app frame, for the cockpit's slot `start-page`. */
  element: AppFrameElement;
  /** Shows the module of the hash's segment after `home` (any other one: the first), and its part of the next one. */
  choose: (segment: string, part?: string) => void;
};

// Whether an entry of the history is a place of the module "Specs" (`#home/specs`, `#home/specs/…`).
function isSpecsPlace(entry: NavigationHistoryEntry | undefined): boolean {
  const hash = entry?.url === null || entry?.url === undefined ? '' : new URL(entry.url).hash;

  return hash === '#home/specs' || hash.startsWith('#home/specs/');
}

/** The home of the pages `items`; `open(id)` shows one of them. */
function createHome(items: readonly NavTreeItem[], open: (id: string) => void): ExplorerHome {
  const frame = document.createElement('ui-app-frame');
  const allModules = Object.keys(moduleLabels) as HomeModule[];
  const hrefOf = (module: HomeModule) => (module === allModules[0] ? '#' : `#${HOME_ID}/${module}`);

  // The modules shown: "Statistics" only where a server gives statistics (the development server).
  let modules: HomeModule[] = allModules.filter((module) => module !== 'statistics');

  // What the hash asked for last: chosen again when the modules change.
  let asked = { segment: '', part: '' };

  const showTabs = (): void => {
    frame.modules = modules.map((module) => ({ id: module, label: moduleLabels[module], href: hrefOf(module) }));
  };

  frame.slot = 'start-page';
  frame.className = 'explorer__home-frame';
  frame.hideBreadcrumb = true;
  showTabs();

  frame.innerHTML = `
    <div class="explorer__home" data-module="introduction">${overviewHtml(HOME_ID) ?? ''}</div>
    <div class="explorer__home" data-module="getting-started" hidden>${overviewHtml(GETTING_STARTED_ID) ?? ''}</div>
    <div class="explorer__home" data-module="components" hidden>
      <ui-text-field class="explorer__home-filter" label="Filter" placeholder="Filter the components" clearable>
      </ui-text-field>
      <div class="explorer__home-groups"></div>
      <ui-status-view kind="no-results" hidden></ui-status-view>
    </div>
    <div class="explorer__home" data-module="design-tokens" hidden></div>
    <div class="explorer__home" data-module="texts" hidden></div>
    <div class="explorer__home" data-module="testing" hidden>${overviewHtml(TESTING_ID) ?? ''}</div>
    <div class="explorer__home" data-module="lit" hidden>${overviewHtml(LIT_ID) ?? ''}</div>
    <div class="explorer__home explorer__home--files" data-module="specs" hidden></div>
    <div class="explorer__home" data-module="statistics" hidden></div>
    <div class="explorer__home" data-module="license" hidden>${licenseHtml}</div>
  `;

  // The specs: loaded when the module is shown first (all the files' notes and highlighted source); a file chosen
  // there is a new entry of the history.
  let specs: Promise<FileList> | undefined;

  const loadSpecs = (): Promise<FileList> => {
    specs ??= import('./specs.js').then(({ createSpecs }) => {
      const files = createSpecs((id) => {
        history.pushState(null, '', `${location.pathname}${location.search}#${HOME_ID}/specs/${id}`);
      });

      frame.querySelector('[data-module="specs"]')!.append(files.element);

      return files;
    });

    return specs;
  };

  // The texts: loaded when the module is shown first (every default's highlighted source); a language chosen there
  // is a new entry of the history.
  let texts: Promise<TextsModule> | undefined;

  const loadTexts = (): Promise<TextsModule> => {
    texts ??= import('./texts.js').then(({ createTexts }) => {
      const module = createTexts((language) => {
        history.pushState(null, '', `${location.pathname}${location.search}#${HOME_ID}/texts/${language}`);
      });

      frame.querySelector('[data-module="texts"]')!.append(module.element);

      return module;
    });

    return texts;
  };

  runOverviewDemos(HOME_ID, frame.querySelector('[data-module="introduction"]')!);

  // The hero: after the lead, before the first section.
  frame.querySelector('.explorer__home ui-heading[level="2"]')?.insertAdjacentHTML('beforebegin', homeHero);

  const filter = frame.querySelector<TextFieldElement>('.explorer__home-filter')!;
  const groups = frame.querySelector<HTMLElement>('.explorer__home-groups')!;
  const nothing = frame.querySelector<HTMLElement>('ui-status-view')!;

  // The cards of the pages that have every word of the filter, by their folders (else their groups) in the items' order.
  const showCards = (): void => {
    const words = filter.value.toLowerCase().split(/\s+/).filter((word) => word !== '');

    const shown = items.filter((item) => {
      const text = `${item.label} ${item.description ?? ''} ${item.folder ?? item.group ?? ''}`.toLowerCase();

      return words.every((word) => text.includes(word));
    });

    groups.replaceChildren(
      ...[...Map.groupBy(shown, (item) => item.folder ?? item.group ?? '')].map(([group, groupItems]) => {
        const section = document.createElement('section');
        const heading = document.createElement('ui-heading');
        const grid = document.createElement('ui-grid');

        heading.className = 'explorer__home-heading';
        heading.level = 2;
        heading.textContent = group;
        grid.minColumnWidth = '16rem';
        grid.append(...groupItems.map((item) => cardOf(item, open)));
        section.append(heading, grid);

        return section;
      }),
    );

    nothing.hidden = shown.length > 0;
  };

  // Back and Forward of the frame, only in "Specs": steps in the browser's history (the frame's own, as nobody cancels
  // its events), each possible while the entry it leads to is a place of the module too (a file, a declaration in it).
  const showSteps = (): void => {
    const entries = navigation.entries();
    const index = navigation.currentEntry?.index ?? -1;
    const inSpecs = frame.active === 'specs';

    frame.back = inSpecs && index > 0 && isSpecsPlace(entries[index - 1]) ? {} : null;
    frame.forward = inSpecs && index >= 0 && isSpecsPlace(entries[index + 1]) ? {} : null;
  };

  let litRuns = false;

  const choose = (segment: string, part = ''): void => {
    const module = modules.find((each) => each === segment) ?? modules[0]!;

    asked = { segment, part };

    // The file the hash asked for last, when several were asked for while the module loaded; without a part: the
    // first file.
    if (module === 'specs') {
      void loadSpecs().then((files) => {
        if (asked.segment === segment) {
          files.choose(asked.part);
        }
      });
    }

    // Likewise the language.
    if (module === 'texts') {
      void loadTexts().then((loaded) => {
        if (asked.segment === segment) {
          loaded.choose(asked.part);
        }
      });
    }

    for (const part of frame.querySelectorAll<HTMLElement>('[data-module]')) {
      part.hidden = part.dataset['module'] !== module;
    }

    const tokens = frame.querySelector<HTMLElement>('[data-module="design-tokens"]')!;

    if (module === 'design-tokens' && tokens.childElementCount === 0) {
      createDesignTokens(tokens);
    }

    // Once: the demos register their elements.
    if (module === 'lit' && !litRuns) {
      litRuns = true;
      runOverviewDemos(LIT_ID, frame.querySelector('[data-module="lit"]')!);
    }

    frame.active = module;
    showSteps();
  };

  // A choice in a list, a link in a source, a step: a new current entry. The home lives as long as the page.
  navigation.addEventListener('currententrychange', showSteps);

  filter.addEventListener('input', showCards);

  // A module's tab, "Home": a new entry of the history.
  frame.addEventListener('navigate', (event) => {
    const { href } = (event as CustomEvent<AppFrameNavigateDetail>).detail;
    const module = modules.find((each) => hrefOf(each) === href) ?? modules[0]!;

    event.preventDefault();
    history.pushState(null, '', `${location.pathname}${location.search}${module === modules[0] ? '' : href}`);
    choose(module);
  });

  // The statistics: asked for at the start and whenever the window gets the focus (the command ran, or a source
  // file changed meanwhile). The module is there while the server gives any.
  const statisticsModule = frame.querySelector<HTMLElement>('[data-module="statistics"]')!;
  let shownStatistics = '';

  const showStatistics = async (): Promise<void> => {
    const statistics = await loadStatistics();
    const html = statistics === null ? '' : statisticsHtml(statistics);

    if (html === shownStatistics) {
      return;
    }

    shownStatistics = html;
    statisticsModule.innerHTML = html;
    modules = allModules.filter((module) => module !== 'statistics' || html !== '');
    showTabs();
    choose(asked.segment, asked.part);
  };

  window.addEventListener('focus', () => void showStatistics());

  showCards();
  choose('');
  void showStatistics();

  return { element: frame, choose };
}

// A page's card: a card button with its icon, its label and its description.
function cardOf(item: NavTreeItem, open: (id: string) => void): HTMLElement {
  const card = document.createElement('ui-card-button');

  card.heading = item.label;
  card.description = item.description ?? '';

  // The pages' icons are CSS images, drawn as a mask in the color of the card button's icon.
  if (typeof item.icon === 'string') {
    const icon = document.createElement('span');

    icon.slot = 'icon';
    icon.className = 'explorer__card-icon';
    icon.style.maskImage = item.icon;
    card.append(icon);
  }

  card.addEventListener('click', () => open(item.id));

  return card;
}
