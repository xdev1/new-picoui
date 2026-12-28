import type { IconContent, ItemContent } from '../../index.js';
import { createRegistry } from './registry.js';
import type { VElement } from './vdom/types.js';
import { h } from './vdom/vdom.js';

export type { ContentRenderer, IconProps, ItemContentProps, MountedContent };
export { addContentRenderer, contentElementOf, Icon, ItemContentPlace, iconElementOf, mountContent, passContentOn };

// The app's content inside an element's shadow root: the icons and the content of items (a menu's, a nav tree's).
//
// - The place: an internal element where it shows. A CSS image it draws itself; of anything else it only has a slot.
// - The container: an internal element with the content, a child of the element the app made, so the content is in the
//   app's own DOM. Each of this package's elements between them passes the slot on (a menu button in the nav tree in
//   the cockpit).
// - The renderer: renders the content into its container; the app's DOM nodes here, a framework's by the entries
//   `picoui/react` and `/vue`.

/** A content a renderer has put into its container. */
type MountedContent = {
  update(content: unknown): void;
  unmount(): void;
};

/** Renders the content of a framework. */
type ContentRenderer = {
  /** Whether a content is this framework's. */
  matches(content: unknown): boolean;
  /** Renders it into its container, a child of the app's element in the document. */
  mount(container: HTMLElement, content: unknown): MountedContent;
};

const nodeRenderer: ContentRenderer = {
  matches: (content) => typeof content === 'function',
  mount(container, content) {
    let shown: unknown;

    const show = (next: unknown): void => {
      if (next !== shown) {
        shown = next;
        container.replaceChildren((next as () => Node)());
      }
    };

    show(content);

    return { update: show, unmount: () => container.replaceChildren() };
  },
};

const renderers = new Set<ContentRenderer>([nodeRenderer]);

/** Adds the renderer of a framework's content (again: no change). */
function addContentRenderer(renderer: ContentRenderer): void {
  renderers.add(renderer);
}

const rendererOf = (content: unknown): ContentRenderer | undefined =>
  [...renderers].find((renderer) => renderer.matches(content));

function warnOf(content: unknown): void {
  console.warn('picoui: nothing renders this content. Is the entry of its framework imported?', content);
}

/**
 * Renders a content as all there is in a container of the document: the app's DOM node (a function that makes it), or
 * what the framework of a loaded entry renders. For a package beside this one, whose content is not an item's.
 */
function mountContent(container: HTMLElement, content: unknown): MountedContent {
  let current: { renderer: ContentRenderer; content: MountedContent } | undefined;

  const update = (next: unknown): void => {
    const renderer = rendererOf(next);

    if (renderer !== undefined && renderer === current?.renderer) {
      current.content.update(next);

      return;
    }

    current?.content.unmount();
    current = undefined;

    if (renderer === undefined) {
      container.replaceChildren();
      warnOf(next);
    } else {
      // Of its own, so what a framework leaves in it goes with it.
      const place = document.createElement('span');

      place.style.display = 'contents';
      container.replaceChildren(place);
      current = { renderer, content: renderer.mount(place, next) };
    }
  };

  update(content);

  return {
    update,
    unmount: () => {
      current?.content.unmount();
      current = undefined;
      container.replaceChildren();
    },
  };
}

// The shadow roots without any DOM of the app's: a content in one belongs to their host's children.
const passingRoots = new WeakSet<Node>();

/** A shadow root of this package's elements: it passes the app's content on to its host. */
function passContentOn(root: ShadowRoot): void {
  passingRoots.add(root);
}

type Container = {
  readonly element: HTMLElement;
  // Puts it back where something removed it (a host's children replaced by a script of the app).
  restore(): void;
  remove(): void;
};

let names = 0;

function containerOf(place: HTMLElement, isIcon: boolean): Container {
  const name = `content-${++names}`;
  const element = document.createElement(containerTagOf());
  // From the place outwards: a slot in it, filled by a child of its host, which is the next slot or the container.
  const steps: { parent: Node; child: HTMLElement }[] = [];
  let parent = place;

  for (let root = place.getRootNode(); passingRoots.has(root); root = parent.getRootNode()) {
    const slot = document.createElement('slot');

    slot.name = name;

    if (parent !== place) {
      slot.slot = name;
    }

    steps.push({ parent, child: slot });
    parent = (root as ShadowRoot).host as HTMLElement;
  }

  // No box of its own, whatever a host's `::slotted` says: the content is laid out in its place.
  element.style.display = 'contents';
  element.toggleAttribute('data-icon', isIcon);

  if (parent !== place) {
    element.slot = name;
  }

  steps.push({ parent, child: element });

  const restore = (): void => {
    for (const step of steps) {
      if (step.child.parentNode !== step.parent) {
        step.parent.appendChild(step.child);
      }
    }
  };

  restore();

  return { element, restore, remove: () => steps.forEach((step) => step.child.remove()) };
}

type ContentKind = 'icon' | 'picture' | 'content';

// A place's CSS gives an icon its size and its color. `data-image`: a CSS image, as a mask or in its own colors.
const placeCss = /* css */ `
  :host {
    display: inline-block;
    flex: none;
  }

  :host([data-kind='content']) {
    display: block;
    flex: initial;
    min-width: 0;
  }

  :host([data-image='mask']) {
    background: currentColor;
    mask: center / contain no-repeat;
  }

  :host([data-image='picture']) {
    background: center / contain no-repeat;
  }

  .box {
    display: contents;
  }

  :host([data-kind='icon']:not([data-image])) .box {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
  }
`;

// An icon fills its place, unless the app's CSS gives it a size.
const containerCss = /* css */ `
  :host([data-icon]) ::slotted(svg) {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

// One stylesheet per source, made on first use, as the classes: a server has neither.
const sheets = new Map<string, CSSStyleSheet>();

function attachRoot(element: HTMLElement, css: string): ShadowRoot {
  const root = element.attachShadow({ mode: 'open' });
  let sheet = sheets.get(css);

  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    sheets.set(css, sheet);
  }

  root.adoptedStyleSheets = [sheet];

  return root;
}

const containerTagOf = createRegistry('content', () =>
  class extends HTMLElement {
    constructor() {
      super();
      attachRoot(this, containerCss).append(document.createElement('slot'));
    }
  });

type PlaceElement = HTMLElement & {
  kind: ContentKind;
  content: IconContent | ItemContent;
};

const placeTagOf = createRegistry('place', () =>
  class extends HTMLElement implements PlaceElement {
    #kind: ContentKind = 'icon';

    #content: IconContent | ItemContent = '';

    #mounted: { renderer: ContentRenderer; container: Container; content: MountedContent } | undefined;

    constructor() {
      super();

      const box = document.createElement('span');

      box.className = 'box';
      box.append(document.createElement('slot'));
      attachRoot(this, placeCss).append(box);
    }

    get kind(): ContentKind {
      return this.#kind;
    }

    // Once, before the content.
    set kind(kind: ContentKind) {
      this.#kind = kind;
    }

    get content(): IconContent | ItemContent {
      return this.#content;
    }

    set content(content: IconContent | ItemContent) {
      this.#content = content;
      this.#draw();
    }

    connectedCallback(): void {
      this.#draw();
    }

    // A move takes it out and puts it in again at once: only one that stays out is over.
    disconnectedCallback(): void {
      queueMicrotask(() => {
        if (!this.isConnected) {
          this.#unmount();
        }
      });
    }

    #draw(): void {
      const content: unknown = this.#content;
      const image = typeof content === 'string' ? content : '';
      const isPicture = this.#kind === 'picture';

      this.style.maskImage = isPicture ? '' : image;
      this.style.backgroundImage = isPicture ? image : '';

      if (typeof content === 'string') {
        this.dataset['image'] = isPicture ? 'picture' : 'mask';
        this.#unmount();
      } else {
        delete this.dataset['image'];

        if (this.isConnected) {
          this.#render(content);
        }
      }

      this.dataset['kind'] = isPicture ? 'icon' : this.#kind;
    }

    #render(content: unknown): void {
      const renderer = rendererOf(content);

      if (renderer !== undefined && renderer === this.#mounted?.renderer) {
        this.#mounted.container.restore();
        this.#mounted.content.update(content);

        return;
      }

      this.#unmount();

      if (renderer === undefined) {
        warnOf(content);
      } else {
        const container = containerOf(this, this.#kind !== 'content');

        this.#mounted = { renderer, container, content: renderer.mount(container.element, content) };
      }
    }

    #unmount(): void {
      this.#mounted?.content.unmount();
      this.#mounted?.container.remove();
      this.#mounted = undefined;
    }
  });

type IconProps = {
  icon: IconContent;
  class: string;
  key?: string | undefined;
};

/** An icon in a tree of the virtual DOM; its class gives its size and its color. */
function Icon({ icon, class: className, key }: IconProps): VElement {
  return h(placeTagOf(), { key, class: className, content: icon, 'aria-hidden': 'true' });
}

type ItemContentProps = {
  content: ItemContent;
  class: string;
};

/** The content of an item in a tree of the virtual DOM. */
function ItemContentPlace({ content, class: className }: ItemContentProps): VElement {
  // The kind first: the content is drawn by it.
  return h(placeTagOf(), { class: className, kind: 'content', content, 'aria-hidden': 'true' });
}

type PlaceOptions = {
  // The element of the same place in the last render, where there was one: it is used again, so its content stays.
  previous?: Element | undefined;
};

/** An icon for an element that builds its DOM itself. `picture`: a CSS image in its own colors. */
function iconElementOf(
  icon: IconContent,
  className: string,
  { picture = false, previous }: PlaceOptions & { picture?: boolean } = {},
): HTMLElement {
  return placeOf(picture ? 'picture' : 'icon', icon, className, previous);
}

/** The content of an item, for an element that builds its DOM itself. */
function contentElementOf(content: ItemContent, className: string, { previous }: PlaceOptions = {}): HTMLElement {
  return placeOf('content', content, className, previous);
}

// Not read by assistive tech: the item has its label.
function placeOf(
  kind: ContentKind,
  content: IconContent | ItemContent,
  className: string,
  previous: Element | undefined,
): HTMLElement {
  const isPlace = previous?.localName === placeTagOf();
  const element = (isPlace ? previous : document.createElement(placeTagOf())) as PlaceElement;

  element.className = className;
  element.setAttribute('aria-hidden', 'true');
  element.kind = kind;
  element.content = content;

  return element;
}
