/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/quick-search-element.js';
import type {
  QuickSearchAppearance,
  QuickSearchItem,
  QuickSearchLoader,
  QuickSearchSelectDetail,
} from '../../index.js';
import { Icon } from '../shared/app-content.js';
import { component, createHost } from '../shared/component.js';
import { markedRanges, matchesWords, rankOf, searchWords } from '../shared/search.js';
import { createLocalizer } from '../shared/texts.js';
import { constant } from '../shared/utils.js';
import type { VElement } from '../shared/vdom/types.js';
import { Fragment, h } from '../shared/vdom/vdom.js';
import { isMac, matchesShortcut, parseShortcut, shortcutLabelOf, shortcutText } from './shortcut.js';
import { quickSearchStyles } from './styles.js';

export { QuickSearchElement };

// So long after the last typed letter (in ms), `load` is asked.
const LOAD_DELAY = 200;

// How many entries Page Up and Page Down move by.
const PAGE = 10;

const LIST_ID = 'list';

const appearances = constant(['default', 'dark'] as const satisfies readonly QuickSearchAppearance[]);

// A section of the list: the entries of one group of one source (`items`, or what `load` gave).
type Section = { key: string; label: string; items: readonly QuickSearchItem[] };

type Localizer = ReturnType<typeof createLocalizer>;

// The entries by their groups, in the order the groups first appear.
function sectionsOf(source: string, items: readonly QuickSearchItem[]): Section[] {
  const groups = new Map<string, QuickSearchItem[]>();

  for (const item of items) {
    groups.getOrInsertComputed(item.group ?? '', () => []).push(item);
  }

  return [...groups].map(([label, entries]) => ({ key: `${source}:${label}`, label, items: entries }));
}

// A label with the typed words marked.
function markedLabel(label: string, words: readonly string[]) {
  const ranges = markedRanges(label, words);

  return (
    <>
      {ranges.flatMap((range, index) => [
        label.slice(ranges[index - 1]?.end ?? 0, range.start),
        <mark class="mark">{label.slice(range.start, range.end)}</mark>,
      ])}
      {label.slice(ranges.at(-1)?.end ?? 0)}
    </>
  );
}

// Whether the user types into what a key went to: a key without a modifier is its text then.
function typesInto(target: EventTarget | undefined): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'));
}

/**
 * A quick search: a modal dialog with a field and the entries that fit the typed text (pages, records, commands),
 * opened by a key (`shortcut`: Ctrl+K, on a Mac ⌘K) or by the app (`open`). Its `items` it searches itself, the best
 * match first; `load` gives more for the typed text, e.g. a server's records. The arrow keys move through the
 * entries, Enter chooses one: its `onSelect`, else the cancelable `select` (`QuickSearchSelectDetail`), then its
 * `href` opened by script.
 *
 * It has no box and no button: the app opens it from one of its own, e.g. an action of its cockpit. The app
 * registers it under a tag of its choice:
 * ```html
 * <app-quick-search placeholder="Search pages and customers"></app-quick-search>
 * ```
 */
class QuickSearchElement extends component({
  props: {
    items: {
      type: Array,
      default: [] as readonly QuickSearchItem[],
    },
    load: {
      type: Function,
      default: null as QuickSearchLoader | null,
    },
    recent: {
      type: Array,
      default: [] as readonly string[],
    },
    open: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    shortcut: {
      type: String,
      default: 'Mod+K',
      normalize: (value) => shortcutText(value),
      check: (value) => parseShortcut(value) !== undefined,
      attr: { reflected: true },
    },
    placeholder: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    anchor: {
      type: Object,
      default: null as Element | null,
    },
    appearance: {
      type: String,
      default: 'default' as QuickSearchAppearance,
      check: (value) => appearances.includes(value),
      attr: { reflected: true },
    },
  },
  styles: quickSearchStyles,
  events: {
    select: {
      type: CustomEvent<QuickSearchSelectDetail>,
    },
    toggle: {
      type: Event,
    },
  },
}) implements api.QuickSearchElement {
  readonly #host = createHost(this, () => this.#render());

  // The typed text, the highlighted entry's place in the list, and what `load` gave for the text.
  #query = '';

  #active = 0;

  #loaded: readonly QuickSearchItem[] = [];

  #loading = false;

  #failed = false;

  // The wait before `load` is asked, and the request that runs.
  #timer: ReturnType<typeof setTimeout> | undefined;

  #request: AbortController | undefined;

  // The entries of the last render, in the list's order.
  #options: readonly QuickSearchItem[] = [];

  // Whether the last render was an open one, and whether the dialog was shown when `toggle` fired last.
  #rendered = false;

  #shown = false;

  // The highlighted entry is to be scrolled into view: it moved by a key.
  #reveal = false;

  constructor() {
    super();

    const onKey = (event: KeyboardEvent) => this.#onShortcut(event);
    const onResize = () => this.#place();

    this.#host.addController({
      hostConnected: () => {
        this.ownerDocument.addEventListener('keydown', onKey);
        this.ownerDocument.defaultView?.addEventListener('resize', onResize);
      },
      hostDisconnected: () => {
        this.ownerDocument.removeEventListener('keydown', onKey);
        this.ownerDocument.defaultView?.removeEventListener('resize', onResize);
        this.open = false;
        this.#sync();
      },
      hostUpdated: () => this.#sync(),
    });
  }

  get shortcutLabel(): string {
    const shortcut = parseShortcut(this.shortcut);
    const text = createLocalizer(this.#host.i18n);

    return shortcut == null ? '' : shortcutLabelOf(shortcut, isMac(), {
      ctrl: text('quickSearchKeyCtrl', null),
      alt: text('quickSearchKeyAlt', null),
      shift: text('quickSearchKeyShift', null),
    });
  }

  // The shortcut, anywhere on the page: it opens and closes. Not a key the app took already (a canceled one), not in
  // a part of the page that is not shown, and a key without Ctrl, Alt or ⌘ not while the user types.
  #onShortcut(event: KeyboardEvent): void {
    const shortcut = parseShortcut(this.shortcut);

    if (shortcut == null || event.defaultPrevented || event.repeat || !matchesShortcut(shortcut, event, isMac())) {
      return;
    }

    const plain = !(event.ctrlKey || event.altKey || event.metaKey);

    if ((plain && typesInto(event.composedPath()[0])) || !this.#isShown()) {
      return;
    }

    event.preventDefault();
    this.open = !this.open;
  }

  // Whether the element is in a part of the page that is shown (jsdom cannot tell: yes).
  #isShown(): boolean {
    const probe = this.shadowRoot!.querySelector<HTMLElement>('.probe');

    return probe === null || typeof probe.checkVisibility !== 'function' || probe.checkVisibility();
  }

  // After a render: the dialog as `open` says, the highlighted entry in view, and `toggle` once it changed.
  #sync(): void {
    const dialog = this.shadowRoot!.querySelector<HTMLDialogElement>('.dialog');

    if (dialog === null || typeof dialog.showModal !== 'function') {
      return;
    }

    if (this.open && !dialog.open && this.isConnected) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>('.input')?.focus();
    } else if (!this.open && dialog.open) {
      dialog.close();
    }

    this.#place();

    if (this.#reveal) {
      this.#reveal = false;

      const active = dialog.querySelector<HTMLElement>('.option[data-active]');

      if (typeof active?.scrollIntoView === 'function') {
        active.scrollIntoView({ block: 'nearest' });
      }
    }

    if (dialog.open !== this.#shown) {
      this.#shown = dialog.open;
      this.dispatchEvent(new Event('toggle'));
    }
  }

  // The dialog's place: over its `anchor`, at that one's top edge and centered in its width (measured: the values
  // are known only now, so they are inline); without one the stylesheet's, in the upper part of the window. The
  // entries have the room below that edge.
  #place(): void {
    const dialog = this.shadowRoot!.querySelector<HTMLDialogElement>('.dialog');
    const panel = dialog?.querySelector<HTMLElement>('.panel');

    if (dialog == null || !this.open) {
      return;
    }

    const rect = this.anchor?.getBoundingClientRect();
    const view = this.ownerDocument.documentElement;
    const top = rect === undefined ? undefined : Math.max(0, rect.top);

    dialog.style.marginTop = top === undefined ? '' : `${top}px`;
    dialog.style.left = rect === undefined ? '' : `${Math.max(0, rect.left)}px`;
    dialog.style.right = rect === undefined ? '' : `${Math.max(0, view.clientWidth - rect.right)}px`;

    if (panel != null) {
      panel.style.maxHeight = top === undefined ? '' : `calc(100dvh - ${top}px - 1em)`;
    }
  }

  // It opens empty, and a closed one loads nothing.
  #reset(): void {
    clearTimeout(this.#timer);
    this.#request?.abort();
    this.#request = undefined;
    this.#query = '';
    this.#active = 0;
    this.#loaded = [];
    this.#loading = false;
    this.#failed = false;
  }

  #type(query: string): void {
    this.#query = query;
    this.#active = 0;
    this.#reveal = true;

    clearTimeout(this.#timer);
    this.#request?.abort();
    this.#request = undefined;
    this.#failed = false;

    const text = query.trim();

    // What was loaded stays until the new entries come; without a text there are none.
    if (this.load === null || text === '') {
      this.#loaded = [];
      this.#loading = false;
    } else {
      this.#loading = true;
      this.#timer = setTimeout(() => void this.#load(text), LOAD_DELAY);
    }

    this.#host.requestUpdate();
  }

  async #load(query: string): Promise<void> {
    const request = new AbortController();
    let loaded: readonly QuickSearchItem[] | undefined;

    this.#request = request;

    try {
      loaded = await this.load?.(query, request.signal);
    } catch (error) {
      // An aborted request's error is expected; any other is the developer's to see.
      if (!request.signal.aborted) {
        console.error(error);
      }
    }

    // A newer text, or closed meanwhile: not this one's entries.
    if (request.signal.aborted || this.#request !== request) {
      return;
    }

    this.#request = undefined;
    this.#loaded = loaded ?? [];
    this.#loading = false;
    this.#failed = loaded === undefined;
    this.#host.requestUpdate();
  }

  // The sections of the list: the `items` that fit the typed text, the best first, then what `load` gave. Without a
  // text the `recent` ones first, under their heading, then the other items in their order.
  #sections(text: Localizer): Section[] {
    const words = searchWords(this.#query);

    if (words.length > 0) {
      const fitting = this.items
        .filter((item) => matchesWords(words, [item.label, item.description, item.group]))
        .map((item) => ({ item, rank: rankOf(item.label, this.#query) }))
        .sort((a, b) => a.rank - b.rank)
        .map(({ item }) => item);

      return [...sectionsOf('items', fitting), ...sectionsOf('loaded', this.#loaded)];
    }

    // An id of no item is not shown, an id given twice once.
    const recent = [...new Set(this.recent)]
      .map((id) => this.items.find((item) => item.id === id))
      .filter((item) => item !== undefined);

    const others = this.items.filter((item) => !recent.includes(item));

    return [
      ...(recent.length === 0 ? [] : [{ key: 'recent', label: text('quickSearchRecent', null), items: recent }]),
      // The entries without a group first: they have no heading.
      ...sectionsOf('items', [
        ...others.filter((item) => item.group === undefined),
        ...others.filter((item) => item.group !== undefined),
      ]),
    ];
  }

  #move(to: number): void {
    const count = this.#options.length;

    if (count > 0) {
      this.#active = Math.max(0, Math.min(count - 1, to));
      this.#reveal = true;
      this.#host.requestUpdate();
    }
  }

  #onKey(event: KeyboardEvent): void {
    const count = this.#options.length;
    const active = Math.min(this.#active, count - 1);

    // Up and Down go around the ends; a page stops at them.
    const target = event.key === 'ArrowDown'
      ? (active + 1) % Math.max(count, 1)
      : event.key === 'ArrowUp'
      ? (active - 1 + count) % Math.max(count, 1)
      : event.key === 'PageDown'
      ? active + PAGE
      : event.key === 'PageUp'
      ? active - PAGE
      : undefined;

    if (target !== undefined) {
      event.preventDefault();
      this.#move(target);
    } else if (event.key === 'Enter') {
      event.preventDefault();

      const item = this.#options[active];

      if (item !== undefined) {
        this.#choose(item);
      }
    }
  }

  // The user chose an entry: the dialog closes first (the focus is back where it was), then the entry's own
  // `onSelect`, else `select`, and its `href` unless a router took it.
  #choose(item: QuickSearchItem): void {
    this.open = false;
    // Reading the shadow root renders: the dialog is closed now.
    void this.shadowRoot;

    if (item.onSelect !== undefined) {
      item.onSelect();

      return;
    }

    const detail: QuickSearchSelectDetail = item.href === undefined
      ? { id: item.id }
      : { id: item.id, href: item.href };
    const event = new CustomEvent('select', { detail, bubbles: true, composed: true, cancelable: true });

    if (this.dispatchEvent(event) && item.href !== undefined) {
      location.assign(item.href);
    }
  }

  #render(): VElement {
    if (this.open !== this.#rendered) {
      this.#rendered = this.open;
      this.#reset();
    }

    const text = createLocalizer(this.#host.i18n);

    return (
      <div class="root">
        <span class="probe" aria-hidden="true" />
        <dialog
          class="dialog"
          part="dialog"
          data-appearance={this.appearance}
          data-anchored={this.anchor === null ? undefined : ''}
          aria-label={this.label === '' ? text('quickSearchLabel', null) : this.label}
          onclose={() => {
            this.open = false;
          }}
          onclick={(event: MouseEvent) => {
            // A click on the backdrop (the dialog itself, not what is in it).
            if (event.target === event.currentTarget) {
              this.open = false;
            }
          }}
        >
          {this.open ? this.#panel(text) : null}
        </dialog>
      </div>
    );
  }

  #panel(text: Localizer): VElement {
    const sections = this.#sections(text);
    const options = sections.flatMap((section) => section.items);
    const words = searchWords(this.#query);
    const active = Math.min(this.#active, options.length - 1);
    let index = -1;

    this.#options = options;

    const status = this.#failed
      ? text('quickSearchLoadError', null)
      : this.#loading
      ? text('quickSearchLoading', null)
      : options.length === 0
      ? text('quickSearchNoMatches', null)
      : text('quickSearchCount', { count: options.length });

    return (
      <div class="panel" key="panel">
        <div class="field">
          <span class="search-icon" aria-hidden="true" />
          <input
            class="input"
            part="input"
            type="text"
            role="combobox"
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            enterkeyhint="go"
            aria-label={this.label === '' ? text('quickSearchLabel', null) : this.label}
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={LIST_ID}
            aria-activedescendant={active < 0 ? undefined : `option-${active}`}
            placeholder={this.placeholder === '' ? text('quickSearchPlaceholder', null) : this.placeholder}
            value={this.#query}
            oninput={(event: Event) => this.#type((event.currentTarget as HTMLInputElement).value)}
            onkeydown={(event: KeyboardEvent) => this.#onKey(event)}
          />
        </div>
        {/* A press on an entry keeps the focus in the field. */}
        <div
          class="list"
          part="list"
          id={LIST_ID}
          role="listbox"
          aria-label={this.label === '' ? text('quickSearchLabel', null) : this.label}
          onmousedown={(event: MouseEvent) => event.preventDefault()}
        >
          {sections.map((section, sectionIndex) => (
            <div
              class="section"
              key={section.key}
              role="group"
              aria-labelledby={section.label === '' ? undefined : `heading-${sectionIndex}`}
            >
              {section.label === ''
                ? null
                : <div class="heading" part="heading" id={`heading-${sectionIndex}`}>{section.label}</div>}
              {section.items.map((item) => {
                const place = ++index;

                return (
                  <div
                    class="option"
                    part="option"
                    key={item.id}
                    id={`option-${place}`}
                    role="option"
                    aria-selected={String(place === active)}
                    data-active={place === active ? '' : undefined}
                    onpointermove={() => {
                      if (this.#active !== place) {
                        this.#active = place;
                        this.#host.requestUpdate();
                      }
                    }}
                    onclick={() => this.#choose(item)}
                  >
                    {item.icon === undefined ? null : <Icon class="icon" icon={item.icon} />}
                    <span class="text">
                      <span class="label">{markedLabel(item.label, words)}</span>
                      {item.description === undefined ? null : <span class="description">{item.description}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div class="bottom">
          <span class="status" part="status" role="status" data-failed={this.#failed ? '' : undefined}>{status}</span>
          <span class="footer" part="footer" aria-hidden="true">
            <span class="hint">
              <kbd class="key">↑</kbd>
              <kbd class="key">↓</kbd>
              {text('quickSearchHintMove', null)}
            </span>
            <span class="hint">
              <kbd class="key">↵</kbd>
              {text('quickSearchHintSelect', null)}
            </span>
            <span class="hint">
              <kbd class="key">Esc</kbd>
              {text('quickSearchHintClose', null)}
            </span>
          </span>
        </div>
      </div>
    );
  }
}
