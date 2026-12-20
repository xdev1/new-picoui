import { constant } from '../../main/components/shared/utils.js';
import type { AppFrameElement, AppFrameNavigateDetail, NavTreeItem, TextFieldElement } from '../../main/index.js';
import { overviewHtml, runOverviewDemos } from '../react/example-page.js';
import { createAgentNotes } from './agent-notes.js';
import type { FileList } from './file-list.js';
import { homeHero } from './hero.js';
import { licenseHtml } from './license.js';
import { loadStatistics, statisticsHtml } from './statistics.js';
import './home.css';

export type { ExplorerHome };
export { createHome, HOME_ID, homeLinks };

// The explorer's home, the cockpit's own start page: this package's app frame (no title: the top bar has the project's name) with a module
// per part: "Introduction" (a text, `home.overview.md`, with the hero of `hero.ts` after its lead),
// "Getting started" (a text, `getting-started.overview.md`), "Components" (every page as a card, by its folder,
// with a filter), "Testing" (the docs' page `docs/testing.mdx`), "Agent notes" (every file of notes for coding agents, `agent-notes.ts`), "API" (the files that
// declare the package's API, `api-files.ts`; loaded when it is shown first), "Statistics" (the project's numbers,
// `statistics.ts`; only while they are up to date) and "MIT License" (the package's license and third-party notices,
// `license.ts`). The hash of a module but the first is `#home/<module>`.

// The first segment of the home's hashes: no page has this id.
const HOME_ID = 'home';

// The modules, the first the one the home opens with.
const MODULE_LABELS = {
  introduction: 'Introduction',
  'getting-started': 'Getting started',
  components: 'Components',
  testing: 'Testing',
  'agent-notes': 'Agent notes',
  api: 'API',
  statistics: 'Statistics',
  license: 'MIT License',
} as const;

// The modules that are always there, as links (the explorer's quick search); the first one's hash is the explorer's own.
const homeLinks = constant(
  Object.entries(MODULE_LABELS)
    .filter(([id]) => id !== 'statistics')
    .map(([id, label], index) => ({ id, label, href: index === 0 ? '#' : `#${HOME_ID}/${id}` })),
);

// The overview of the module "Getting started" (`getting-started.overview.md`): no page has this id.
const GETTING_STARTED_ID = 'getting-started';

// The overview of the module "Testing": the docs' page `docs/testing.mdx`, as it is; no page has this id.
const TESTING_ID = 'testing';

type HomeModule = keyof typeof MODULE_LABELS;

type ExplorerHome = {
  /** The app frame, for the cockpit's slot `start-page`. */
  element: AppFrameElement;
  /** Shows the module of the hash's segment after `home` (any other one: the first), and its part of the next one. */
  choose: (segment: string, part?: string) => void;
};

/** The home of the pages `items`; `open(id)` shows one of them. */
function createHome(items: readonly NavTreeItem[], open: (id: string) => void): ExplorerHome {
  const frame = document.createElement('ui-app-frame');
  const allModules = Object.keys(MODULE_LABELS) as HomeModule[];
  const hrefOf = (module: HomeModule) => (module === allModules[0] ? '#' : `#${HOME_ID}/${module}`);

  // The modules shown: "Statistics" only while the server has statistics that are up to date.
  let modules: HomeModule[] = allModules.filter((module) => module !== 'statistics');

  // What the hash asked for last: chosen again when the modules change.
  let asked = { segment: '', part: '' };

  const showTabs = (): void => {
    frame.modules = modules.map((module) => ({ id: module, label: MODULE_LABELS[module], href: hrefOf(module) }));
  };

  frame.slot = 'start-page';
  frame.className = 'ui-explorer__home-frame';
  frame.hideBreadcrumb = true;
  showTabs();

  frame.innerHTML = `
    <div class="ui-explorer__home" data-module="introduction">${overviewHtml(HOME_ID) ?? ''}</div>
    <div class="ui-explorer__home" data-module="getting-started" hidden>${overviewHtml(GETTING_STARTED_ID) ?? ''}</div>
    <div class="ui-explorer__home" data-module="components" hidden>
      <ui-text-field class="ui-explorer__home-filter" label="Filter" placeholder="Filter the components" clearable>
      </ui-text-field>
      <div class="ui-explorer__home-groups"></div>
      <ui-status-view kind="no-results" hidden></ui-status-view>
    </div>
    <div class="ui-explorer__home" data-module="testing" hidden>${overviewHtml(TESTING_ID) ?? ''}</div>
    <div class="ui-explorer__home ui-explorer__home--files" data-module="agent-notes" hidden></div>
    <div class="ui-explorer__home ui-explorer__home--files" data-module="api" hidden></div>
    <div class="ui-explorer__home" data-module="statistics" hidden></div>
    <div class="ui-explorer__home" data-module="license" hidden>${licenseHtml}</div>
  `;

  // The agent notes: a file chosen there is a new entry of the history.
  const notes = createAgentNotes(items, (id) => {
    history.pushState(null, '', `${location.pathname}${location.search}#${HOME_ID}/agent-notes/${id}`);
  });

  frame.querySelector('[data-module="agent-notes"]')!.append(notes.element);

  // The API's files: loaded when the module is shown first (all the files' highlighted source); a file chosen there
  // is a new entry of the history.
  let apiFiles: Promise<FileList> | undefined;

  const loadApiFiles = (): Promise<FileList> => {
    apiFiles ??= import('./api-files.js').then(({ createApiFiles }) => {
      const files = createApiFiles((id) => {
        history.pushState(null, '', `${location.pathname}${location.search}#${HOME_ID}/api/${id}`);
      });

      frame.querySelector('[data-module="api"]')!.append(files.element);

      return files;
    });

    return apiFiles;
  };

  runOverviewDemos(HOME_ID, frame.querySelector('[data-module="introduction"]')!);

  // The hero: after the lead, before the first section.
  frame.querySelector('.ui-explorer__home h2')?.insertAdjacentHTML('beforebegin', homeHero);

  const filter = frame.querySelector<TextFieldElement>('.ui-explorer__home-filter')!;
  const groups = frame.querySelector<HTMLElement>('.ui-explorer__home-groups')!;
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

        heading.className = 'ui-explorer__home-heading';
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

  const choose = (segment: string, part = ''): void => {
    const module = modules.find((each) => each === segment) ?? modules[0]!;

    asked = { segment, part };

    // Without a part: the first file.
    if (module === 'agent-notes') {
      notes.choose(part);
    }

    // The file the hash asked for last, when several were asked for while the module loaded.
    if (module === 'api') {
      void loadApiFiles().then((files) => {
        if (asked.segment === segment) {
          files.choose(asked.part);
        }
      });
    }

    for (const part of frame.querySelectorAll<HTMLElement>('[data-module]')) {
      part.hidden = part.dataset['module'] !== module;
    }

    frame.active = module;
  };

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
  // file changed meanwhile). The module comes and goes with them.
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

// A page's card: a button with its icon, its label and its description.
function cardOf(item: NavTreeItem, open: (id: string) => void): HTMLElement {
  const card = document.createElement('button');
  const icon = document.createElement('span');
  const label = document.createElement('span');
  const description = document.createElement('span');

  card.type = 'button';
  card.className = 'ui-explorer__card';
  icon.className = 'ui-explorer__card-icon';
  label.className = 'ui-explorer__card-label';
  description.className = 'ui-explorer__card-description';

  // The pages' icons are CSS images, drawn as a mask in the accent.
  if (typeof item.icon === 'string') {
    icon.style.maskImage = item.icon;
  }

  label.textContent = item.label;
  description.textContent = item.description ?? '';
  card.append(icon, label, description);
  card.addEventListener('click', () => open(item.id));

  return card;
}
