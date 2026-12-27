/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/list-detail/list-detail-element.js';
import type { ListDetailAction, ListDetailGroup, ListDetailItem, ListDetailSelectDetail } from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { ContextMenuElement } from '../context-menu/context-menu-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { Icon, ItemContentPlace } from '../shared/app-content.js';
import { component, createHost } from '../shared/component.js';
import { isFilled } from '../shared/elements.js';
import { cssLength } from '../shared/layout.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { withTooltip } from '../shared/tooltip.js';
import type { VElement } from '../shared/vdom/types.js';
import { Fragment, h } from '../shared/vdom/vdom.js';
import { SplitPanelElement } from '../split-panel/split-panel-element.js';
import { TooltipElement } from '../tooltip/tooltip-element.js';
import { listDetailStyles } from './styles.js';

export { ListDetailElement };

// Narrower than this (its own width, in its `em`), the list and the content show one at a time.
const NARROW_WIDTH = 45;

// The limits of the list's width while the user may change it.
const MIN_LIST_WIDTH = '10em';
const MAX_LIST_WIDTH = '70%';

const backTag = createRegistry('list-detail-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('list-detail-menu-button', () => class extends MenuButtonElement {});
const contextMenuTag = createRegistry('list-detail-context-menu', () => class extends ContextMenuElement {});
const splitPanelTag = createRegistry('list-detail-split-panel', () => class extends SplitPanelElement {});
const tooltipTag = createRegistry('list-detail-tooltip', () => class extends TooltipElement {});

// The entries under their groups: those without a group first, then the groups the app names, in its order and also
// without entries, then the others in the order of their first entries.
function groupsOf(
  items: readonly ListDetailItem[],
  named: readonly ListDetailGroup[],
): readonly (readonly [string, readonly ListDetailItem[]])[] {
  const groups = new Map<string, readonly ListDetailItem[]>([
    ['', []],
    ...named.map(({ name }) => [name, []] as const),
    ...Map.groupBy(items, (item) => item.group ?? ''),
  ]);

  return [...groups].filter(([group, entries]) => group !== '' || entries.length > 0);
}

/**
 * A list of entries (`items`) and, beside it, the app's content of the chosen one (`selected`): messages, contacts,
 * records. A click on an entry fires the cancelable `select`, then the entry is the chosen one; the app shows its
 * content in the default slot. In a narrow place one of the two shows, with a button back to the list.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-list-detail label="Messages"><article>…</article></app-list-detail>
 * ```
 * ```ts
 * list.items = [{ id: 'offer', label: 'Anna Berger', description: 'The offer', detail: '10:42' }];
 * list.addEventListener('select', (event) => show(event.detail.id));
 * ```
 */
class ListDetailElement extends component({
  props: {
    items: {
      type: Array,
      default: [] as readonly ListDetailItem[],
    },
    groups: {
      type: Array,
      default: [] as readonly ListDetailGroup[],
    },
    selected: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    listWidth: {
      type: String,
      default: '20em',
      check: (value) => cssLength(value),
      attr: { reflected: true },
    },
    resizable: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
  styles: listDetailStyles,
  events: {
    select: {
      type: CustomEvent<ListDetailSelectDetail>,
    },
    resize: {
      type: Event,
    },
  },
}) implements api.ListDetailElement {
  readonly #host = createHost(this, () => this.#render());

  // One side at a time: what the split panel of the two sides says.
  #narrow = false;

  #hasTop = false;

  // The entry focused last, since the chosen one changed.
  #focused = '';

  // The entry with the tab stop: the one focused last, else the chosen one, else the first.
  #current = '';

  // The chosen entry of the last render.
  #rendered = '';

  // The chosen entry that was scrolled into view.
  #revealed = '';

  // The ids of the entries of the last render.
  #listed: ReadonlySet<string> = new Set();

  constructor() {
    super();

    this.#host.addController({
      hostUpdated: () => {
        this.#restart();
        this.#reveal();
      },
    });
  }

  // Entries that are all other ones than before (another page, another folder) start at the list's top.
  #restart(): void {
    const before = this.#listed;

    this.#listed = new Set(this.items.map(({ id }) => id));

    if (before.size > 0 && this.#listed.size > 0 && before.isDisjointFrom(this.#listed)) {
      this.shadowRoot!.querySelector('.scroll')!.scrollTop = 0;
      // The chosen entry, if it is among them, is scrolled to again.
      this.#revealed = '';
    }
  }

  // The split panel shows one side from now on, or both again.
  #onToggle(event: Event): void {
    this.#narrow = (event.currentTarget as SplitPanelElement).single;
    this.#host.requestUpdate();
  }

  // The user is done moving the line between the sides: the list has that width now.
  #onResize(event: Event): void {
    const panel = event.currentTarget as SplitPanelElement;

    // Not a field's `change` in the app's content.
    if (event.target === panel && panel.position !== this.listWidth) {
      this.listWidth = panel.position;
      this.dispatchEvent(new Event('resize'));
    }
  }

  #entryOf(id: string): HTMLElement | undefined {
    return this.#entries().find((entry) => entry.dataset['id'] === id);
  }

  #entries(): HTMLElement[] {
    return [...this.shadowRoot!.querySelectorAll<HTMLElement>('.entry')];
  }

  // Scrolls the list, and only it, to another chosen entry that is not in view.
  #reveal(): void {
    if (this.selected === this.#revealed) {
      return;
    }

    const entry = this.#entryOf(this.selected);

    // Not there yet (entries that are still to come), or none is chosen.
    if (entry === undefined) {
      this.#revealed = '';

      return;
    }

    this.#revealed = this.selected;

    const list = entry.closest('.scroll')!;
    const box = list.getBoundingClientRect();
    const { top, bottom } = entry.getBoundingClientRect();

    if (top < box.top || bottom > box.bottom) {
      list.scrollTop += top < box.top ? top - box.top : bottom - box.bottom;
    }
  }

  // The user chose an entry, or (`''`) went back to the list. Not bubbling: the app's content may have a list, too.
  #choose(id: string): void {
    const before = this.selected;

    if (id === before) {
      return;
    }

    const detail: ListDetailSelectDetail = { id };

    if (this.dispatchEvent(new CustomEvent('select', { detail, cancelable: true }))) {
      this.selected = id;
    }

    // One side took the other's place, with what had the focus: it goes on on the other one.
    if (this.#narrow && this.selected === id) {
      // The split panel shows the other side with its next render: reading its shadow root runs it now, as what is
      // not shown takes no focus.
      void this.shadowRoot!.querySelector('.layout')?.shadowRoot;

      if (id === '') {
        (this.#entryOf(before) ?? this.#entries()[0])?.focus();
      } else {
        this.shadowRoot!.querySelector<HTMLElement>('.back')?.focus();
      }
    }
  }

  // The arrows move and choose at once; in a narrow place, where the content would take the list's place, they only
  // move.
  #onKeyDown(event: KeyboardEvent): void {
    const entries = this.#entries();
    const index = entries.indexOf(event.composedPath()[0] as HTMLElement);

    if (index < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    const last = entries.length - 1;

    const next = new Map([
      ['ArrowDown', Math.min(index + 1, last)],
      ['ArrowUp', Math.max(index - 1, 0)],
      ['Home', 0],
      ['End', last],
    ]).get(event.key);

    if (next === undefined) {
      return;
    }

    event.preventDefault();

    const entry = entries[next]!;

    entry.focus();

    if (!this.#narrow) {
      this.#choose(entry.dataset['id']!);
    }
  }

  #onFocusIn(event: FocusEvent): void {
    const id = (event.composedPath()[0] as HTMLElement).dataset['id'];

    if (id !== undefined && id !== this.#focused) {
      this.#focused = id;
      this.#host.requestUpdate();
    }
  }

  #render(): VElement {
    const { items, selected, label, listWidth, resizable } = this;
    const text = createLocalizer(this.#host.i18n);
    const groups = groupsOf(items, this.groups);
    const actions = new Map(this.groups.map(({ name, action }) => [name, action]));

    if (selected !== this.#rendered) {
      this.#rendered = selected;
      this.#focused = '';
    }

    this.#current = [this.#focused, selected].find((id) => items.some((item) => item.id === id))
      ?? groups[0]?.[1][0]?.id
      ?? '';

    // The two sides are the panes of this package's split panel: it sizes the list, shows one side in a narrow
    // place, and has the line between them, which the user drags while `resizable`.
    return h(
      splitPanelTag(),
      {
        'class': 'layout',
        // The line between the sides is a part of this element too.
        'exportparts': 'divider',
        'data-narrow': this.#narrow ? '' : undefined,
        'position': listWidth,
        'min': resizable ? MIN_LIST_WIDTH : '',
        'max': resizable ? MAX_LIST_WIDTH : '',
        'disabled': !resizable,
        'singleBelow': `${NARROW_WIDTH}em`,
        'shown': selected === '' ? 'start' : 'end',
        'label': text('listDetailResize', null),
        'ontoggle': (event: Event) => this.#onToggle(event),
        'onchange': (event: Event) => this.#onResize(event),
      },
      <>
        <section class="list" part="list" slot="start" aria-label={label === '' ? undefined : label}>
          <div class="top" hidden={!this.#hasTop}>
            <slot
              name="top"
              onslotchange={(event: Event) => {
                this.#hasTop = isFilled(event.currentTarget as HTMLSlotElement);
                this.#host.requestUpdate();
              }}
            />
          </div>
          <div
            class="scroll"
            onkeydown={(event: KeyboardEvent) => this.#onKeyDown(event)}
            onfocusin={(event: FocusEvent) => this.#onFocusIn(event)}
          >
            {items.length === 0 && <div class="no-items">{text('listDetailNoItems', null)}</div>}
            {groups.map(([group, entries], index) => (
              <div class="group" key={`group:${group}`}>
                {group !== '' && (
                  <div class="group-label">
                    <span id={`group-${index}`}>{group}</span>
                    {this.#action(actions.get(group))}
                  </div>
                )}
                <ul aria-labelledby={group === '' ? undefined : `group-${index}`}>
                  {entries.map((item) => <li key={item.id}>{this.#row(item)}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>
        <div class="detail" part="detail" slot="end">
          {this.#narrow && h(
            backTag(),
            {
              key: 'back',
              class: 'back',
              part: 'back',
              type: 'button',
              variant: 'subtle',
              onclick: () => this.#choose(''),
            },
            <span class="back-icon" aria-hidden="true" />,
            text('listDetailBack', null),
          )}
          <slot key="detail" hidden={selected === ''} />
          <slot key="empty" name="empty" hidden={selected !== ''} />
        </div>
      </>,
    );
  }

  // A group's action: this package's subtle button with only its icon, named by its label (also its tooltip).
  #action(action: ListDetailAction | undefined): VElement | null {
    if (action === undefined) {
      return null;
    }

    return withTooltip(
      tooltipTag(),
      action.label,
      h(
        backTag(),
        {
          class: 'group-action',
          type: 'button',
          variant: 'subtle',
          'aria-label': action.label,
          onclick: () => action.onSelect(),
        },
        <Icon class="group-action-icon" icon={action.icon} />,
      ),
    );
  }

  #row(item: ListDetailItem): VElement {
    const { label, menu } = item;
    const entry = this.#entry(item);

    if (menu === undefined || menu.length === 0) {
      return entry;
    }

    return h(
      contextMenuTag(),
      { items: menu },
      <div class="row">
        {entry}
        {h(
          menuButtonTag(),
          {
            class: 'row-menu',
            variant: 'subtle',
            placement: 'bottom-end',
            chevronless: true,
            // One per entry would be too many tab stops: the keyboard has the context menu.
            tabindex: '-1',
            'aria-label': createLocalizer(this.#host.i18n)('listDetailActionsFor', { label }),
            items: menu,
          },
          <span class="dots" aria-hidden="true" />,
        )}
      </div>,
    );
  }

  #entry({ id, label, description = '', detail = '', icon, marked = false, content }: ListDetailItem): VElement {
    const markedText = marked ? createLocalizer(this.#host.i18n)('listDetailMarked', null) : '';
    const described = [markedText, detail, description].filter((each) => each !== '').join(', ');

    return (
      <button
        type="button"
        class="entry"
        part="entry"
        data-id={id}
        data-marked={marked ? '' : undefined}
        tabindex={id === this.#current ? '0' : '-1'}
        aria-current={id === this.selected ? 'true' : undefined}
        aria-label={content === undefined ? undefined : label}
        aria-description={content === undefined || described === '' ? undefined : described}
        onclick={() => this.#choose(id)}
      >
        {content === undefined
          ? (
            <>
              {icon !== undefined && <Icon class="icon" icon={icon} />}
              <span class="texts">
                <span class="line">
                  <span class="label">{label}</span>
                  {marked && <span class="dot" aria-hidden="true" />}
                  {marked && <span class="marked-text">{markedText}</span>}
                  {detail !== '' && <span class="detail-text">{detail}</span>}
                </span>
                {description !== '' && <span class="description">{description}</span>}
              </span>
            </>
          )
          : <ItemContentPlace class="content" content={content} />}
      </button>
    );
  }
}
