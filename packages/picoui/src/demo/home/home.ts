import type { AppFrameElement, AppFrameNavigateDetail, NavTreeItem, TextFieldElement } from '../../main/index.js';
import { icons } from '../icons.js';
import { overviewHtml, runOverviewDemos } from '../react/example-page.js';
import './home.css';

export type { DemoHome };
export { createHome, HOME_ID };

// The demo's home, the cockpit's own start page: this package's app frame (a home icon for its title) with a module per part, "Introduction" (a
// text, `home.overview.md`) and "Components" (every page as a card, by its group, with a filter). The hash of a
// module but the first is `#home/<module>`.

// The first segment of the home's hashes: no page has this id.
const HOME_ID = 'home';

// The modules, the first the one the home opens with.
const MODULE_LABELS = { introduction: 'Introduction', components: 'Components' } as const;

type HomeModule = keyof typeof MODULE_LABELS;

type DemoHome = {
  /** The app frame, for the cockpit's slot `start-page`. */
  element: AppFrameElement;
  /** Shows the module of the hash's segment after `home`; any other one: the first. */
  choose: (segment: string) => void;
};

/** The home of the pages `items`; `open(id)` shows one of them. */
function createHome(items: readonly NavTreeItem[], open: (id: string) => void): DemoHome {
  const frame = document.createElement('ui-app-frame');
  const modules = Object.keys(MODULE_LABELS) as HomeModule[];
  const hrefOf = (module: HomeModule) => (module === modules[0] ? '#' : `#${HOME_ID}/${module}`);

  frame.slot = 'start-page';
  frame.className = 'ui-demo__home-frame';
  frame.hideBreadcrumb = true;
  frame.modules = modules.map((module) => ({ id: module, label: MODULE_LABELS[module], href: hrefOf(module) }));

  frame.innerHTML = `
    <span slot="icon" class="ui-demo__home-icon"></span>
    <div class="ui-demo__home" data-module="introduction">${overviewHtml(HOME_ID) ?? ''}</div>
    <div class="ui-demo__home" data-module="components" hidden>
      <ui-text-field class="ui-demo__home-filter" label="Filter" placeholder="Filter the components" clearable>
      </ui-text-field>
      <div class="ui-demo__home-groups"></div>
      <ui-status-view kind="no-results" hidden></ui-status-view>
    </div>
  `;

  runOverviewDemos(HOME_ID, frame);

  // In place of a title: the top bar has the project's name already.
  frame.querySelector<HTMLElement>('.ui-demo__home-icon')!.style.maskImage = icons.home;

  const filter = frame.querySelector<TextFieldElement>('ui-text-field')!;
  const groups = frame.querySelector<HTMLElement>('.ui-demo__home-groups')!;
  const nothing = frame.querySelector<HTMLElement>('ui-status-view')!;

  // The cards of the pages that have every word of the filter, by their groups in the items' order.
  const showCards = (): void => {
    const words = filter.value.toLowerCase().split(/\s+/).filter((word) => word !== '');

    const shown = items.filter((item) => {
      const text = `${item.label} ${item.description ?? ''} ${item.group ?? ''}`.toLowerCase();

      return words.every((word) => text.includes(word));
    });

    groups.replaceChildren(
      ...[...Map.groupBy(shown, (item) => item.group ?? '')].map(([group, groupItems]) => {
        const section = document.createElement('section');
        const heading = document.createElement('h2');
        const grid = document.createElement('ui-grid');

        heading.className = 'ui-demo__home-heading';
        heading.textContent = group;
        grid.minColumnWidth = '16rem';
        grid.append(...groupItems.map((item) => cardOf(item, open)));
        section.append(heading, grid);

        return section;
      }),
    );

    nothing.hidden = shown.length > 0;
  };

  const choose = (segment: string): void => {
    const module = modules.find((each) => each === segment) ?? modules[0]!;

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

  showCards();
  choose('');

  return { element: frame, choose };
}

// A page's card: a button with its icon, its label and its description.
function cardOf(item: NavTreeItem, open: (id: string) => void): HTMLElement {
  const card = document.createElement('button');
  const icon = document.createElement('span');
  const label = document.createElement('span');
  const description = document.createElement('span');

  card.type = 'button';
  card.className = 'ui-demo__card';
  icon.className = 'ui-demo__card-icon';
  label.className = 'ui-demo__card-label';
  description.className = 'ui-demo__card-description';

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
