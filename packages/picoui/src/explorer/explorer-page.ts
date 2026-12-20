import { constant } from '../main/components/shared/utils.js';
import type { IconContent, NavTreeElement, NavTreeItem, NavTreeNavigateDetail } from '../main/index.js';
import { icon } from './icons.js';
import type { ExplorerStack } from './stack.js';
import { currentStack, onStackChange } from './stack.js';

export type { ExplorerPage, ExplorerPageConfig };
export { CONTENT_ICONS, createExplorerPage };

// A page of the explorer: a navigation at its start edge (a sidebar as high as the page: this package's nav tree, the
// page's title its headline, the page's icon before it), and beside it the page's sides, of which one shows and
// scrolls: "Examples" and "API" (the reference), each of the explorer's stack (`stack.ts`): those of the custom elements, of
// the React components or of the Vue components.
//
// - A page may have an overview (the config's `overview`): a third side, the first in the navigation and the one the
//   page opens with, the same for every stack.
// - A page may have a playground (the config's `playground`): a side of its own right after the overview, the same for
//   every stack: its title ("Data table playground") and an empty place (`.ui-explorer__playground`), which the
//   explorer fills. Its hash's segment:
//   `playground`.
// - A page may have decisions (the config's `decisions`): a fourth side, the last, the same for every stack: what was
//   decided for the page's components, their `AGENTS.md` (`decisions.ts`). Its hash's segment: `decisions`.
// - A side with parts has a folder in the navigation, its parts the folder's items; else it is an item itself, at its
//   place among the folders.
//   - Views (elements with `data-view`, their name in `data-label`): one shows at a time, the chosen one.
//   - Else sections: the side's headings of level 2 (this package's `<ui-heading>`), which a choice scrolls to. Fewer
//     than two: no parts.
//   - Read from the side's content, again whenever it changes (a React side renders later).
// - The hash's segments after the page's: `api` for that side, then the part; the first of each is left out
//   (`#inputs`, `#inputs/textarea`, `#inputs/api`). The stack is the URL's query's.
//   - With an overview, the page's own hash is the overview's, and the examples always have a segment: their part,
//     or `examples` without parts (`#date-picker`, `#date-picker/date`, `#date-picker/api`). A part of the overview
//     comes after `overview` (`#date-picker/overview/keyboard`): an example may have its name.
// - A change of the stack shows the same side of the other stack, at the same part; at its first one when it has no
//   such part (the chosen one is kept: the change back shows it again).

const SIDES = constant(['overview', 'playground', 'examples', 'api', 'decisions']);

const SIDE_LABELS = constant({
  overview: 'Overview',
  playground: 'Playground',
  examples: 'Examples',
  api: 'API',
  decisions: 'Decisions',
});

// The headings of a side's sections: this package's, of level 2 (also those of a text written in Markdown).
const SECTION_HEADINGS = 'ui-heading[level="2"]';

// Remix Icon's `reactjs-fill` (Apache License 2.0): the path of its 24 by 24 view box.
const REACT_ICON_PATH =
  'M14.448 16.2394C13.8809 17.0412 13.2933 17.7714 12.7015 18.4146C14.3738 20.0375 15.9291 20.7975 16.792 20.2993C17.6549 19.8011 17.7744 18.0742 17.2051 15.8145C16.3521 16.0054 15.426 16.1492 14.448 16.2394ZM13.138 16.3265C12.7641 16.342 12.3845 16.3499 12.0003 16.3499C11.6161 16.3499 11.2365 16.342 10.8627 16.3265C11.2394 16.8188 11.6208 17.2749 12.0003 17.6905C12.3798 17.2749 12.7612 16.8188 13.138 16.3265ZM18.1787 8.43278C20.8434 9.19718 22.5837 10.4672 22.5837 11.9999C22.5837 13.5325 20.8434 14.8026 18.1787 15.567C18.8491 18.2569 18.6193 20.399 17.292 21.1653C15.9647 21.9316 13.9947 21.0595 12.0003 19.134C10.006 21.0595 8.03596 21.9316 6.70866 21.1653C5.38136 20.399 5.15158 18.2569 5.82195 15.567C3.15724 14.8026 1.41699 13.5325 1.41699 11.9999C1.41699 10.4672 3.15724 9.19718 5.82195 8.43278C5.15158 5.74288 5.38136 3.60075 6.70866 2.83443C8.03596 2.06811 10.006 2.94019 12.0003 4.86569C13.9947 2.94019 15.9647 2.06811 17.292 2.83443C18.6193 3.60075 18.8491 5.74288 18.1787 8.43278ZM17.2051 8.18527C17.7744 5.92558 17.6549 4.19865 16.792 3.70046C15.9291 3.20226 14.3738 3.96221 12.7015 5.58509C13.2933 6.2283 13.8809 6.95849 14.448 7.76031C15.426 7.85054 16.3521 7.99432 17.2051 8.18527ZM6.79554 15.8145C6.22624 18.0742 6.34577 19.8011 7.20866 20.2993C8.07155 20.7975 9.62688 20.0375 11.2992 18.4146C10.7073 17.7714 10.1197 17.0412 9.55262 16.2394C8.57467 16.1492 7.6485 16.0054 6.79554 15.8145ZM10.8627 7.67324C11.2365 7.65776 11.6161 7.64987 12.0003 7.64987C12.3845 7.64987 12.7641 7.65776 13.138 7.67324C12.7612 7.18096 12.3798 6.7248 12.0003 6.30922C11.6208 6.7248 11.2394 7.18096 10.8627 7.67324ZM9.55262 7.76031C10.1197 6.95849 10.7073 6.2283 11.2992 5.58509C9.62688 3.96221 8.07155 3.20226 7.20866 3.70046C6.34577 4.19865 6.22624 5.92558 6.79554 8.18527C7.6485 7.99432 8.57467 7.85054 9.55262 7.76031ZM13.8939 15.2797C14.2395 14.7728 14.5772 14.2366 14.9015 13.6749C15.2258 13.1131 15.5213 12.5526 15.7875 11.9999C15.5213 11.4471 15.2258 10.8866 14.9015 10.3249C14.5772 9.76311 14.2395 9.22694 13.8939 8.72005C13.2821 8.6742 12.649 8.64987 12.0003 8.64987C11.3517 8.64987 10.7185 8.6742 10.1067 8.72005C9.76112 9.22694 9.42347 9.76311 9.09914 10.3249C8.77481 10.8866 8.4793 11.4471 8.21312 11.9999C8.4793 12.5526 8.77481 13.1131 9.09914 13.6749C9.42347 14.2366 9.76112 14.7728 10.1067 15.2797C10.7185 15.3255 11.3517 15.3499 12.0003 15.3499C12.649 15.3499 13.2821 15.3255 13.8939 15.2797ZM15.1785 15.1484C15.7932 15.0683 16.3789 14.9661 16.9286 14.8452C16.7584 14.3087 16.5541 13.7504 16.3161 13.178C16.1426 13.5095 15.9596 13.8421 15.7675 14.1749C15.5754 14.5076 15.3788 14.8324 15.1785 15.1484ZM8.82218 8.85133C8.20747 8.93147 7.62174 9.03367 7.07208 9.15454C7.24223 9.691 7.44659 10.2494 7.68454 10.8218C7.85806 10.4903 8.04101 10.1576 8.23311 9.82487C8.42522 9.49212 8.62185 9.16736 8.82218 8.85133ZM7.07208 14.8452C7.62174 14.9661 8.20747 15.0683 8.82218 15.1484C8.62185 14.8324 8.42522 14.5076 8.23311 14.1749C8.04101 13.8421 7.85806 13.5095 7.68454 13.178C7.44659 13.7504 7.24223 14.3087 7.07208 14.8452ZM6.09439 14.6C6.35551 13.7659 6.69407 12.8919 7.10491 11.9999C6.69407 11.1078 6.35551 10.2339 6.09439 9.39969C3.85279 10.0365 2.41699 11.0035 2.41699 11.9999C2.41699 12.9962 3.85279 13.9632 6.09439 14.6ZM16.9286 9.15454C16.3789 9.03367 15.7932 8.93147 15.1785 8.85133C15.3788 9.16736 15.5754 9.49212 15.7675 9.82487C15.9596 10.1576 16.1426 10.4903 16.3161 10.8218C16.5541 10.2494 16.7584 9.691 16.9286 9.15454ZM17.9063 9.39969C17.6451 10.2339 17.3066 11.1078 16.8957 11.9999C17.3066 12.8919 17.6451 13.7659 17.9063 14.6C20.1479 13.9632 21.5837 12.9962 21.5837 11.9999C21.5837 11.0035 20.1479 10.0365 17.9063 9.39969ZM12.0003 13.879C10.9625 13.879 10.1212 13.0377 10.1212 11.9999C10.1212 10.962 10.9625 10.1207 12.0003 10.1207C13.0382 10.1207 13.8795 10.962 13.8795 11.9999C13.8795 13.0377 13.0382 13.879 12.0003 13.879Z';

// The icons of the sides, of their folder or their item: the examples' of the custom elements markup's angle
// brackets (a line icon like the pages'), the React components' React's logo (filled), the Vue components' a V after
// Vue's; the reference an open book; the overview a window with its parts; the playground Tabler's
// `player-play` and the decisions its `clipboard-check` (MIT).
const CONTENT_ICONS = constant({
  overview: icon(`<path d='M4 5h16v14H4zM4 10h16M10 10v9'/>`),
  playground: icon(`<path d='M7 4v16l13-8z'/>`),
  vanilla: icon(`<path d='M7 8l-4 4l4 4M17 8l4 4l-4 4M14 4l-4 16'/>`),
  react: `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='${REACT_ICON_PATH}'/></svg>`,
    )
  }")`,
  vue: icon(`<path d='M2 4h4l6 10.5L18 4h4L12 21zM8 4l4 7l4-7'/>`),
  api: icon(
    `<path d='M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6v13M12 6v13M21 6v13'/>`,
  ),
  decisions: icon(
    `<path d='M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2'/><rect x='9' y='3' width='6' height='4' rx='2'/><path d='M9 14l2 2l4-4'/>`,
  ),
});

type ExplorerSide = (typeof SIDES)[number];

// The page's contents: the overview, the playground, the examples of each stack, the reference, and the decisions.
type ExplorerContent = ExplorerStack | 'api' | 'overview' | 'playground' | 'decisions';

// A part of a side, as the navigation shows it.
type SidePart = {
  id: string;
  label: string;
  element: HTMLElement;
  view: boolean;
};

type ExplorerPageConfig = {
  /** The page's id: the hash's first segment. */
  id: string;
  /** The page's title, above the navigation. */
  title: string;
  /** The page's icon before the title; without one, none. */
  icon?: IconContent;
  /** The custom elements' examples, as markup. */
  vanilla: string;
  /** The examples of the React and of the Vue components, as markup. */
  components: Readonly<Record<'react' | 'vue', string>>;
  /** The reference, as markup. */
  api: string;
  /** The overview, as markup; without one, the page has none. */
  overview?: string;
  /** Whether the page has a playground, a side of its own; the explorer fills its place. */
  playground?: boolean;
  /** What was decided for the page's components, as markup; without it, the page has no such side. */
  decisions?: string;
};

type ExplorerPage = {
  /** The page's element, to be put into the document. */
  element: HTMLElement;
  /** A content's element (the config's markup). */
  side: (content: ExplorerContent) => HTMLElement;
  /** Chooses from the hash's segments after the page's. */
  choose: (segments: readonly string[]) => void;
  /** The hash of what is chosen on the page. */
  hash: () => string;
  /** Ends what the page listens to. */
  destroy: () => void;
};

function createExplorerPage(config: ExplorerPageConfig): ExplorerPage {
  const element = document.createElement('section');

  element.className = 'ui-explorer__page';

  const playground = config.playground === true
    ? `
      <div class="example-page ui-explorer__playground-head">
        <ui-heading level="2" class="example-page__title">${config.title} playground</ui-heading>
      </div>
      <div class="ui-explorer__playground"></div>
    `
    : '';

  element.innerHTML = `
    <nav class="ui-explorer__nav" aria-label="${config.title}">
      <ui-nav-tree class="ui-explorer__tree" headline="${config.title}"></ui-nav-tree>
    </nav>
    <div class="ui-explorer__content">
      <div class="ui-explorer__side ui-stack" data-side="overview" hidden>${config.overview ?? ''}</div>
      <div class="ui-explorer__side" data-side="playground" hidden>${playground}</div>
      <div class="ui-explorer__side ui-stack" data-side="vanilla">${config.vanilla}</div>
      <div class="ui-explorer__side ui-stack" data-side="react" hidden>${config.components.react}</div>
      <div class="ui-explorer__side ui-stack" data-side="vue" hidden>${config.components.vue}</div>
      <div class="ui-explorer__side ui-stack" data-side="api" hidden>${config.api}</div>
      <div class="ui-explorer__side ui-stack" data-side="decisions" hidden>${config.decisions ?? ''}</div>
    </div>
  `;

  const tree = element.querySelector<NavTreeElement>('ui-nav-tree')!;

  if (config.icon !== undefined) {
    tree.headlineIcon = config.icon;
  }

  const content = element.querySelector<HTMLElement>('.ui-explorer__content')!;
  const hasOverview = config.overview !== undefined;
  const hasPlayground = config.playground === true;
  const hasDecisions = config.decisions !== undefined;

  const sides = SIDES.filter((side) =>
    (side !== 'overview' || hasOverview) && (side !== 'playground' || hasPlayground)
    && (side !== 'decisions' || hasDecisions)
  );

  const firstSide: ExplorerSide = hasOverview ? 'overview' : 'examples';
  const contentOf = (side: ExplorerSide): ExplorerContent => side === 'examples' ? currentStack() : side;
  const elementOf = (content: ExplorerContent) => element.querySelector<HTMLElement>(`[data-side="${content}"]`)!;
  const sideOf = (side: ExplorerSide) => elementOf(contentOf(side));
  const iconOf = (side: ExplorerSide) => CONTENT_ICONS[contentOf(side)];

  // What is chosen: the side, and its part (`''`: the first, or none).
  let chosen: { side: ExplorerSide; part: string } = { side: firstSide, part: '' };
  // A section to scroll to that was not there yet (a side that renders later).
  let pending = false;
  let itemsKey = '';

  const partsOf = (side: ExplorerSide): readonly SidePart[] => {
    const root = sideOf(side);
    const views = [...root.querySelectorAll<HTMLElement>('[data-view]')];

    if (views.length > 0) {
      return views.map((view) => ({
        id: view.dataset['view'] ?? '',
        label: view.dataset['label'] ?? '',
        element: view,
        view: true,
      }));
    }

    const headings = [...root.querySelectorAll<HTMLElement>(SECTION_HEADINGS)]
      .filter((heading) => (heading.textContent ?? '').trim() !== '');

    return headings.length < 2 ? [] : headings.map((heading) => {
      const label = (heading.textContent ?? '').trim();

      return { id: slugOf(label), label, element: heading, view: false };
    });
  };

  const hashOf = (side: ExplorerSide, part: string): string => {
    const first = partsOf(side)[0]?.id ?? '';
    const segments = [config.id, side === 'examples' ? '' : side, part === first ? '' : part];

    // The overview's first part is the page's own hash.
    if (side === 'overview' && segments[2] === '') {
      segments[1] = '';
    }

    // Beside an overview the examples' first part is not the page's own hash.
    if (side === 'examples' && hasOverview) {
      segments[2] = first === '' ? side : part === '' ? first : part;
    }

    return `#${segments.filter((segment) => segment !== '').join('/')}`;
  };

  const itemsOf = (side: ExplorerSide): readonly NavTreeItem[] => {
    const parts = partsOf(side);

    if (parts.length === 0) {
      return [{ id: side, label: SIDE_LABELS[side], href: hashOf(side, ''), icon: iconOf(side) }];
    }

    return parts.map((part) => ({
      id: `${side}/${part.id}`,
      label: part.label,
      href: hashOf(side, part.id),
      folder: SIDE_LABELS[side],
    }));
  };

  // Shows what is chosen; `scroll`: also scrolls to a chosen section (the top for the first one).
  const show = (scroll: boolean): void => {
    const parts = partsOf(chosen.side);
    const part = parts.find((each) => each.id === chosen.part) ?? parts[0];

    for (const content of ['overview', 'playground', 'vanilla', 'react', 'vue', 'api', 'decisions'] as const) {
      elementOf(content).hidden = content !== contentOf(chosen.side);
    }

    for (const each of parts) {
      if (each.view) {
        each.element.hidden = each !== part;
      }
    }

    tree.active = part === undefined ? chosen.side : `${chosen.side}/${part.id}`;

    if (!scroll) {
      return;
    }

    // A part that is not there yet: once the side has it.
    pending = chosen.part !== '' && part?.id !== chosen.part;

    if (part === undefined || part.view || part === parts[0]) {
      content.scrollTop = 0;
    } else {
      part.element.scrollIntoView({ block: 'start' });
    }
  };

  const choose = (side: ExplorerSide, part: string, scroll: boolean): void => {
    chosen = { side, part };
    show(scroll);
  };

  // The navigation again when the sides' parts changed.
  const refresh = (): void => {
    const items = sides.flatMap(itemsOf);
    // The stack too: its folders' icons.
    const key = JSON.stringify([currentStack(), items]);

    if (key !== itemsKey) {
      itemsKey = key;
      tree.folders = sides.map((side) => ({ name: SIDE_LABELS[side], icon: iconOf(side) }));
      tree.items = items;
      show(pending);
    }
  };

  let scheduled = false;

  const observer = new MutationObserver(() => {
    if (!scheduled) {
      scheduled = true;

      requestAnimationFrame(() => {
        scheduled = false;
        refresh();
      });
    }
  });

  observer.observe(content, { childList: true, subtree: true });

  // A choice in the navigation: a new entry of the history. Only the page's own tree: the demos inside fire
  // `navigate` too.
  tree.addEventListener('navigate', (event) => {
    if (event.target !== tree) {
      return;
    }

    const [side, part = ''] = (event as CustomEvent<NavTreeNavigateDetail>).detail.id.split('/');

    event.preventDefault();
    choose(sides.find((each) => each === side) ?? firstSide, part, true);
    history.pushState(null, '', `${location.pathname}${location.search}${hashOf(chosen.side, chosen.part)}`);
  });

  // Another stack: the same side and part; its first part when it has no such one.
  const unsubscribe = onStackChange(() => {
    refresh();
    show(true);
  });

  refresh();

  return {
    element,
    side: elementOf,
    choose: (segments) => {
      const [first, second = ''] = segments;

      if (first === undefined) {
        choose(firstSide, '', true);
      } else if (
        first === 'api' || (first === 'overview' && hasOverview) || (first === 'playground' && hasPlayground)
        || (first === 'decisions' && hasDecisions)
      ) {
        choose(first, second, true);
      } else {
        // `examples`: the side without parts, beside an overview.
        choose('examples', first === 'examples' ? '' : first, true);
      }
    },
    hash: () => hashOf(chosen.side, chosen.part),
    destroy: () => {
      observer.disconnect();
      unsubscribe();
    },
  };
}

// A heading as a segment of the hash: "Text field" is `text-field`.
function slugOf(label: string): string {
  return label.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replaceAll(/^-|-$/g, '');
}
