import type { Menu, MenuConfig, MenuPlacement, MenuSettings, MenuState } from '../../../api/common/menu.js';
import type { OptionalValues } from '../../../api/common/optional-values.js';
import { withoutUndefined } from '../utils.js';
import { edgeEnabled, matchByPrefix, stepEnabled } from './items.js';
import { adoptStyles } from './placement.js';

export { createMenu };

// The type-ahead: letters typed within this time are one search.
const TYPEAHEAD_MS = 500;
// A menu at a point keeps this far from the window's edges.
const POINT_MARGIN = 8;

// The attributes the menu sets; `destroy()` gives back what the caller had.
const triggerAttributes = ['aria-haspopup', 'aria-expanded', 'aria-controls'] as const;
const popupAttributes = [
  'role',
  'tabindex',
  'popover',
  'aria-activedescendant',
  'data-menu-popup',
  'data-placement',
  'data-at-point',
] as const;

// ARIA by element reference (`ariaActiveDescendantElement`): all the latest browsers; not a test's DOM.
const ELEMENT_REFERENCES = typeof Element !== 'undefined' && 'ariaActiveDescendantElement' in Element.prototype;

// Mixed into the ids, so they stay unique beside another copy of this module on the page.
const instance = Math.random().toString(36).slice(2, 8);
let counter = 0;

type Settings<T> =
  & Required<Omit<MenuSettings<T>, 'render' | 'submenu' | 'itemMenu' | 'placement' | 'returnFocus'>>
  & MenuSettings<T>;

// What a menu shares with its parent and its submenus, not part of its API.
type Internal = {
  readonly popup: HTMLElement;
  readonly parent: Internal | undefined;
  isOpen: () => boolean;
  // Whether a pointer down with this path is inside it (its trigger, its anchor as a submenu, its popup, its submenu).
  holds: (path: readonly EventTarget[]) => boolean;
  // Opens it as a submenu at its parent's item.
  openAt: (anchor: HTMLElement, at: 'first' | undefined) => void;
  // Its parent rendered the item again (a new element): it moves there.
  moveTo: (anchor: HTMLElement) => void;
  close: (returnFocus: boolean) => void;
  // A submenu closed: its parent forgets it.
  childClosed: () => void;
};

const internals = new WeakMap<object, Internal>();

/**
 * Makes the client's popup a menu (WAI-ARIA's menu button pattern), opened by a trigger, at a point (a context menu)
 * or from another menu (a submenu). The menu handles the trigger, the keys, the highlight, the focus, a click outside,
 * submenus, and shows and places the popup; the client renders the items from the state (`render`, `subscribe()`).
 */
function createMenu<T>(config: MenuConfig<T>): Menu<T> {
  const { popupContainer: popup, triggerElement: trigger, anchorElement, parent: parentMenu, ...given } = config;
  const parent = parentMenu === undefined ? undefined : internals.get(parentMenu);
  const id = `menu-${instance}-${++counter}`;
  const anchorName = `--${id}`;
  const itemId = (index: number) => `${id}-item-${index}`;
  const savedTrigger = saveAttributes(trigger, triggerAttributes);
  const savedPopup = saveAttributes(popup, popupAttributes);
  const savedPopupId = popup.id;
  const listeners = new Set<(state: MenuState<T>) => void>();

  let settings = withDefaults(given);

  let isOpen = false;
  let activeIndex = -1;
  // The open submenu or item menu, and its item.
  let child: { internal: Internal; index: number } | undefined;
  // The element the popup is placed at while open (its anchor name given), and what had the focus before a menu at a
  // point (it goes back there).
  let placedAt: HTMLElement | undefined;
  let focusBefore: HTMLElement | null = null;

  let typeahead = '';
  let typeaheadTimer: ReturnType<typeof setTimeout> | undefined;
  let scrollFrame = 0;
  let linkFrame = 0;

  const isDisabled = (item: T) => settings.isDisabled(item);
  const isEnabled = (index: number) => !isDisabled(settings.items[index]!);
  const childOf = (index: number, kind: 'submenu' | 'itemMenu') => {
    const item = settings.items[index];
    const menu = item === undefined ? undefined : settings[kind]?.(item);

    return menu === undefined ? undefined : internals.get(menu);
  };

  const submenuOf = (index: number) => childOf(index, 'submenu');
  const itemMenuOf = (index: number) => childOf(index, 'itemMenu');

  let state = currentState();

  popup.id ||= `${id}-popup`;
  popup.setAttribute('role', 'menu');
  popup.setAttribute('tabindex', '-1');
  popup.setAttribute('popover', 'manual');
  popup.toggleAttribute('data-menu-popup', true);
  popup.addEventListener('keydown', onPopupKeyDown);
  popup.addEventListener('contextmenu', preventDefault);

  if (trigger !== undefined) {
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', onTriggerClick);
    trigger.addEventListener('keydown', onTriggerKeyDown);

    if (ELEMENT_REFERENCES) {
      trigger.ariaControlsElements = [popup];
    } else {
      trigger.setAttribute('aria-controls', popup.id);
    }
  }

  const internal: Internal = {
    popup,
    parent,
    isOpen: () => isOpen,
    holds,
    openAt: (anchor, at) => openAtElement(anchor, at),
    moveTo,
    close,
    childClosed: () => {
      child = undefined;
      renderAll();
    },
  };

  renderAll();

  // --- settings ---------------------------------------------------------------------------------------------------

  function withDefaults(changes: OptionalValues<MenuSettings<T>>, base?: Settings<T>): Settings<T> {
    return {
      getLabel: (item: T) => String(item),
      isDisabled: () => false,
      keepOpen: () => false,
      ...base,
      ...withoutUndefined(changes),
    } as Settings<T>;
  }

  // --- open and close ---------------------------------------------------------------------------------------------

  function open(at?: 'first' | 'last'): void {
    const anchor = anchorElement ?? trigger;

    if (anchor !== undefined) {
      openAtElement(anchor, at);
    }
  }

  function openAtElement(anchor: HTMLElement, at: 'first' | 'last' | undefined): void {
    if (isOpen && placedAt === anchor) {
      return;
    }

    close(false);
    placedAt = anchor;
    addAnchorName(anchor, anchorName);
    popup.style.setProperty('position-anchor', anchorName);
    popup.dataset['placement'] = placement();
    show(at);
  }

  function moveTo(anchor: HTMLElement): void {
    if (!isOpen || placedAt === undefined || placedAt === anchor) {
      return;
    }

    removeAnchorName(placedAt, anchorName);
    placedAt = anchor;
    addAnchorName(anchor, anchorName);
  }

  function openAtPoint(x: number, y: number, at?: 'first'): void {
    close(false);
    focusBefore = activeElement();
    popup.toggleAttribute('data-at-point', true);
    popup.style.setProperty('position', 'fixed');
    popup.style.setProperty('left', `${x}px`);
    popup.style.setProperty('top', `${y}px`);
    show(at);
    fitAtPoint(x, y);
  }

  function show(at: 'first' | 'last' | undefined): void {
    isOpen = true;
    activeIndex = at === undefined ? -1 : edgeEnabled(settings.items.length, isEnabled, at === 'first' ? 1 : -1);
    document.addEventListener('pointerdown', onPointerDownOutside, true);
    renderAll();
    popup.focus({ preventScroll: true });
    scrollToActive();
  }

  function close(returnFocus = false): void {
    if (!isOpen) {
      return;
    }

    child?.internal.close(false);
    isOpen = false;
    activeIndex = -1;
    typeahead = '';
    document.removeEventListener('pointerdown', onPointerDownOutside, true);

    if (placedAt !== undefined) {
      removeAnchorName(placedAt, anchorName);
      removeStyle(popup, 'position-anchor');
      placedAt = undefined;
    }

    if (popup.hasAttribute('data-at-point')) {
      popup.removeAttribute('data-at-point');

      for (const property of ['position', 'left', 'top']) {
        removeStyle(popup, property);
      }
    }

    renderAll();
    parent?.childClosed();

    if (returnFocus) {
      const target = parent?.popup ?? settings.returnFocus?.() ?? trigger ?? focusBefore;

      target?.focus({ preventScroll: true });
    }

    focusBefore = null;
  }

  // The whole chain, from its first menu (a choice in a submenu closes them all).
  function closeAll(): void {
    let top: Internal = internal;

    while (top.parent !== undefined) {
      top = top.parent;
    }

    top.close(true);
  }

  function placement(): MenuPlacement {
    return settings.placement ?? (parent === undefined ? 'bottom-start' : 'right-start');
  }

  // A menu at a point: on the other side of it where there is no room, else moved into the window.
  function fitAtPoint(x: number, y: number): void {
    const { width, height } = popup.getBoundingClientRect();
    const fit = (at: number, size: number, room: number) =>
      at + size <= room - POINT_MARGIN
        ? at
        : Math.max(POINT_MARGIN, at - size >= POINT_MARGIN ? at - size : room - size - POINT_MARGIN);

    popup.style.setProperty('left', `${fit(x, width, window.innerWidth)}px`);
    popup.style.setProperty('top', `${fit(y, height, window.innerHeight)}px`);
  }

  function holds(path: readonly EventTarget[]): boolean {
    const own = [trigger, placedAt, popup].some((element) => element !== undefined && path.includes(element));

    return own || child?.internal.holds(path) === true;
  }

  // --- highlight and choice ---------------------------------------------------------------------------------------

  function setActive(index: number, scroll: boolean): void {
    if (index === activeIndex) {
      return;
    }

    activeIndex = index;
    renderAll();

    if (scroll) {
      scrollToActive();
    }
  }

  function choose(index: number, at: 'first' | undefined): void {
    const item = settings.items[index];

    if (item === undefined || !isEnabled(index)) {
      return;
    }

    const submenu = submenuOf(index);

    if (submenu !== undefined) {
      toggleChild(index, submenu, at);
      return;
    }

    if (!settings.keepOpen(item)) {
      closeAll();
    }

    settings.onSelect(item);
  }

  // A submenu or an item menu, at its item; again for the same item: it closes.
  function toggleChild(index: number, menu: Internal, at: 'first' | undefined): void {
    if (child?.index === index) {
      menu.close(false);
      return;
    }

    const anchor = findItem(index);

    if (anchor === null) {
      return;
    }

    child?.internal.close(false);
    activeIndex = index;
    child = { internal: menu, index };
    menu.openAt(anchor, at);
    renderAll();
  }

  // --- events -----------------------------------------------------------------------------------------------------

  // A click from the keyboard (Enter, Space) has no pointer details: it opens at the first item.
  function onTriggerClick(event: MouseEvent): void {
    if (isOpen) {
      close(false);
    } else {
      open(event.detail === 0 ? 'first' : undefined);
    }
  }

  function onTriggerKeyDown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open(event.key === 'ArrowDown' ? 'first' : 'last');
    }
  }

  function onPopupKeyDown(event: KeyboardEvent): void {
    // Only its own popup's keys (the focus is on the popup itself), not those of an element inside it.
    if (event.target !== popup || event.isComposing) {
      return;
    }

    const count = settings.items.length;

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        setActive(stepEnabled(count, isEnabled, activeIndex, event.key === 'ArrowDown' ? 1 : -1), true);
        break;

      case 'Home':
      case 'End':
        setActive(edgeEnabled(count, isEnabled, event.key === 'Home' ? 1 : -1), true);
        break;

      case 'Enter':
      case ' ':
        if (typeahead !== '' && event.key === ' ') {
          typeAhead(event.key);
        } else if (activeIndex >= 0) {
          choose(activeIndex, 'first');
        }

        break;

      case 'ArrowRight':
      case 'ContextMenu':
      case 'F10': {
        // An item's submenu (→ only) or its own menu (→, the ContextMenu key, Shift+F10), at its first item.
        if (event.key === 'F10' && !event.shiftKey) {
          return;
        }

        const submenu = activeIndex >= 0 && event.key === 'ArrowRight' ? submenuOf(activeIndex) : undefined;
        const menu = submenu ?? (activeIndex >= 0 ? itemMenuOf(activeIndex) : undefined);

        if (menu === undefined || child?.index === activeIndex) {
          return;
        }

        toggleChild(activeIndex, menu, 'first');
        break;
      }

      case 'ArrowLeft':
        if (parent === undefined) {
          return;
        }

        close(true);
        break;

      case 'Escape':
        close(true);
        break;

      case 'Tab':
        // Not prevented: the focus moves on from where it went back to (the trigger).
        closeAll();
        return;

      default:
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) {
          return;
        }

        typeAhead(event.key);
    }

    event.preventDefault();
  }

  // Not the browser's menu over the popup (the ContextMenu key opens an item's own menu).
  function preventDefault(event: Event): void {
    event.preventDefault();
  }

  function typeAhead(key: string): void {
    clearTimeout(typeaheadTimer);
    typeahead += key;
    typeaheadTimer = setTimeout(() => (typeahead = ''), TYPEAHEAD_MS);

    // The same letter again and again goes through the items with it.
    const text = /^(.)\1*$/su.test(typeahead) ? typeahead[0]! : typeahead;
    const labels = settings.items.map((item) => settings.getLabel(item));
    const index = matchByPrefix(labels, isEnabled, activeIndex, text);

    if (index >= 0) {
      setActive(index, true);
    }
  }

  function onPointerDownOutside(event: PointerEvent): void {
    if (!holds(event.composedPath())) {
      close(false);
    }
  }

  // --- rendering --------------------------------------------------------------------------------------------------

  function currentState(): MenuState<T> {
    return Object.freeze({
      open: isOpen,
      items: settings.items,
      activeIndex,
      submenuIndex: child?.index ?? -1,
      itemId,
      isDisabled,
    });
  }

  function renderAll(): void {
    state = currentState();
    trigger?.setAttribute('aria-expanded', String(isOpen));
    settings.render?.(state);

    for (const listener of listeners) {
      listener(state);
    }

    showPopup(isOpen);
    linkRendered();

    // Again once a framework has rendered (it may render later than `render` is called).
    cancelAnimationFrame(linkFrame);
    linkFrame = requestAnimationFrame(linkRendered);
  }

  // What refers to the client's item elements, which a render may have replaced: the ARIA, an open submenu's anchor.
  function linkRendered(): void {
    linkAria();

    const anchor = child === undefined ? null : findItem(child.index);

    if (anchor !== null) {
      child!.internal.moveTo(anchor);
    }
  }

  // The popup's `aria-activedescendant`: the highlighted item, found by its id inside the popup. By element reference
  // where the browser has it, else by id.
  function linkAria(): void {
    const item = isOpen && activeIndex >= 0 ? findItem(activeIndex) : null;

    if (ELEMENT_REFERENCES) {
      popup.ariaActiveDescendantElement = item;
    } else {
      setOrRemove(popup, 'aria-activedescendant', item?.id ?? null);
    }
  }

  function findItem(index: number): HTMLElement | null {
    return popup.querySelector<HTMLElement>(`[id="${itemId(index)}"]`);
  }

  // The highlighted item into the popup's view, once the client has rendered it (in the next frame).
  function scrollToActive(): void {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      if (activeIndex >= 0) {
        findItem(activeIndex)?.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  // The top layer's popover; an environment without the Popover API (a test's DOM) keeps it hidden.
  function showPopup(visible: boolean): void {
    if (!('showPopover' in popup) || !popup.isConnected) {
      return;
    }

    const shown = popup.matches(':popover-open');

    if (visible && !shown) {
      // Its placement's stylesheet, in the popup's document or shadow root (a client may move it).
      adoptStyles(popup);
      popup.showPopover();
    } else if (!visible && shown) {
      popup.hidePopover();
    }
  }

  // --- the menu ---------------------------------------------------------------------------------------------------

  const menu: Menu<T> = {
    get state() {
      return state;
    },

    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },

    open,
    openAt: openAtPoint,
    close,

    toggle() {
      if (isOpen) {
        close(false);
      } else {
        open();
      }
    },

    highlight(index) {
      if (index < 0 || (index < settings.items.length && isEnabled(index))) {
        setActive(index, false);
      }
    },

    select(index) {
      choose(index, undefined);
    },

    toggleItemMenu(index) {
      const menu = itemMenuOf(index);

      if (menu !== undefined && isEnabled(index)) {
        toggleChild(index, menu, undefined);
      }
    },

    update(changes) {
      const before = settings.items;

      settings = withDefaults(changes, settings);

      if (settings.items !== before) {
        child?.internal.close(false);
        activeIndex = activeIndex < settings.items.length ? activeIndex : -1;
      }

      if (isOpen && placedAt !== undefined) {
        popup.dataset['placement'] = placement();
      }

      renderAll();
    },

    destroy() {
      close(false);
      clearTimeout(typeaheadTimer);
      cancelAnimationFrame(scrollFrame);
      cancelAnimationFrame(linkFrame);
      listeners.clear();
      internals.delete(menu);

      popup.removeEventListener('keydown', onPopupKeyDown);
      popup.removeEventListener('contextmenu', preventDefault);
      trigger?.removeEventListener('click', onTriggerClick);
      trigger?.removeEventListener('keydown', onTriggerKeyDown);

      if (ELEMENT_REFERENCES) {
        popup.ariaActiveDescendantElement = null;

        if (trigger !== undefined) {
          trigger.ariaControlsElements = null;
        }
      }

      restoreAttributes(trigger, savedTrigger);
      restoreAttributes(popup, savedPopup);
      popup.id = savedPopupId;

      if (savedPopupId === '') {
        popup.removeAttribute('id');
      }
    },
  };

  internals.set(menu, internal);

  return menu;
}

function activeElement(): HTMLElement | null {
  let element = document.activeElement;

  while (element?.shadowRoot?.activeElement) {
    element = element.shadowRoot.activeElement;
  }

  return element instanceof HTMLElement ? element : null;
}

function saveAttributes(element: Element | undefined, names: readonly string[]): Map<string, string | null> {
  return new Map(element === undefined ? [] : names.map((name) => [name, element.getAttribute(name)]));
}

function restoreAttributes(element: Element | undefined, saved: Map<string, string | null>): void {
  if (element === undefined) {
    return;
  }

  for (const [name, value] of saved) {
    setOrRemove(element, name, value);
  }
}

// `anchor-name` is a list: an element may be the anchor of a menu and of something else (a tooltip).
function addAnchorName(element: HTMLElement, name: string): void {
  const names = anchorNames(element);

  if (!names.includes(name)) {
    element.style.setProperty('anchor-name', [...names, name].join(', '));
  }
}

function removeAnchorName(element: HTMLElement, name: string): void {
  const names = anchorNames(element).filter((each) => each !== name);

  if (names.length > 0) {
    element.style.setProperty('anchor-name', names.join(', '));
  } else {
    removeStyle(element, 'anchor-name');
  }
}

function anchorNames(element: HTMLElement): string[] {
  return element.style
    .getPropertyValue('anchor-name')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '' && name !== 'none');
}

// Removes an inline property of ours, and the `style` attribute when nothing else is left in it.
function removeStyle(element: HTMLElement, property: string): void {
  element.style.removeProperty(property);

  if (element.style.length === 0) {
    element.removeAttribute('style');
  }
}

function setOrRemove(element: Element, name: string, value: string | null): void {
  if (value === null) {
    element.removeAttribute(name);
  } else {
    element.setAttribute(name, value);
  }
}
