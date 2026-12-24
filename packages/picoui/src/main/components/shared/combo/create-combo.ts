import { withoutUndefined } from '../utils.js';
import { matchByPrefix, orderByGroup, stepActive } from './options.js';
import { adoptStyles } from './placement.js';
import type { Combo, ComboConfig, ComboItemSource, ComboSettings, ComboState } from './types.js';

export { createCombo };

// `loading` only for a slow source, so a fast one never flashes "Loading…".
const LOADING_DELAY_MS = 100;
// PageDown and PageUp.
const PAGE_STEP = 10;
// The select's type-ahead: letters typed within this time are one search.
const TYPEAHEAD_MS = 500;

// The input's attributes the combo sets; `destroy()` gives back what the caller had.
const inputAttributes = [
  'role',
  'aria-autocomplete',
  'aria-haspopup',
  'aria-expanded',
  'aria-controls',
  'aria-activedescendant',
  'autocomplete',
] as const;

// ARIA by element reference (`ariaActiveDescendantElement`): all the latest browsers; not a test's DOM.
const ELEMENT_REFERENCES = typeof Element !== 'undefined' && 'ariaActiveDescendantElement' in Element.prototype;

// Mixed into the ids, so they stay unique beside another copy of this module on the page.
const instance = Math.random().toString(36).slice(2, 8);
let counter = 0;

// Where the highlight goes once the options are there: the picked option (else the first or the last enabled one), the
// first enabled one, none, or a given item.
type Highlight<T> = 'selected' | 'selectedOrLast' | 'first' | 'none' | { item: T };

type Status = 'ready' | 'loading' | 'error';

// Why the options are refreshed: typing (a source waits for the last keystroke, the old options stay meanwhile),
// opening (the old options belong to another query: gone at once), or a change (the old options stay until the new
// ones are there).
type RefreshReason = 'typing' | 'opening' | 'change';

type Settings<T> = Required<Omit<ComboSettings<T>, 'getGroup' | 'onChange' | 'render'>> & ComboSettings<T>;

/**
 * Makes the client's input a combobox (WAI-ARIA's pattern): a select, a combobox or an autocomplete. The combo handles
 * the input's keys and typing, the loading, the selection, and shows and places the popup; the client renders the
 * popup's content and the chips from the state (`render`), and keeps the field around them (its label, frame, form
 * value and validation).
 */
function createCombo<T>(config: ComboConfig<T>): Combo<T> {
  const { inputElement: input, popupContainer: popup, anchorElement, selected: initial, ...given } = config;
  const anchor = anchorElement ?? input;
  const id = `combo-${instance}-${++counter}`;
  const anchorName = `--${id}`;
  const listboxId = `${id}-listbox`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const savedAttributes = new Map(inputAttributes.map((name) => [name, input.getAttribute(name)]));
  const savedReadOnly = input.readOnly;

  let settings = withDefaults(given);
  let selected: readonly T[] = initial ?? [];

  let isOpen = false;
  // The filter text: what the user typed since the popup opened ('' shows every item).
  let query = '';
  let options: readonly T[] = [];
  let activeIndex = -1;
  let pendingHighlight: Highlight<T> = 'none';

  let status: Status = 'ready';
  let loadingShown = false;
  // The query the source's options are for; `null`: none loaded.
  let loadedQuery: string | null = null;
  let controller: AbortController | undefined;
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let loadingTimer: ReturnType<typeof setTimeout> | undefined;

  let typeahead = '';
  let typeaheadTimer: ReturnType<typeof setTimeout> | undefined;
  let scrollFrame = 0;
  let linkFrame = 0;

  const same = (a: T, b: T) => Object.is(settings.getValue(a), settings.getValue(b));
  const isSelected = (item: T) => selected.some((each) => same(each, item));
  const isDisabled = (item: T) => settings.isDisabled(item);
  const isEnabled = (index: number) => !isDisabled(options[index]!);
  const getLabel = (item: T) => settings.getLabel(item);
  const getGroup = (item: T) => settings.getGroup?.(item);
  const tooShort = () => query.trim().length < settings.minQueryLength;
  const listeners = new Set<(state: ComboState<T>) => void>();

  let state = currentState();

  // The popup: a popover in the top layer, placed at the anchor (the names are inline: only known at run time, and in
  // the anchor's tree, since they are tree-scoped).
  popup.setAttribute('popover', 'manual');
  popup.toggleAttribute('data-combo-popup', true);
  popup.style.setProperty('position-anchor', anchorName);
  anchor.style.setProperty('anchor-name', anchorName);

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-haspopup', 'listbox');
  input.setAttribute('autocomplete', 'off');

  input.addEventListener('keydown', onKeyDown);
  input.addEventListener('input', onInput);
  input.addEventListener('click', onClick);
  input.addEventListener('blur', onBlur);
  popup.addEventListener('pointerdown', keepFocus);

  // --- settings ---------------------------------------------------------------------------------------------------

  function withDefaults(changes: Partial<ComboSettings<T>>, base?: Settings<T>): Settings<T> {
    return {
      getValue: (item: T): unknown => item,
      getLabel: (item: T) => String(item),
      isDisabled: () => false,
      // The current `getLabel`, also after an `update()`.
      filter: (item: T, text: string) =>
        settings.getLabel(item).toLocaleLowerCase().includes(text.trim().toLocaleLowerCase()),
      multiple: false,
      editable: true,
      disabled: false,
      debounce: 200,
      minQueryLength: 0,
      ...base,
      ...withoutUndefined(changes),
    } as Settings<T>;
  }

  function applySettings(): void {
    input.readOnly = !settings.editable;
    input.disabled = settings.disabled;

    if (settings.editable) {
      input.setAttribute('aria-autocomplete', 'list');
    } else {
      input.removeAttribute('aria-autocomplete');
    }

    if (settings.disabled) {
      close();
    }
  }

  // --- items ------------------------------------------------------------------------------------------------------

  // The options for the current query: an array's at once, a source's by loading.
  function refresh(reason: RefreshReason): void {
    const items = settings.items;

    // Too short a query: no options, and nothing loaded.
    if (tooShort()) {
      stopLoading();
      options = [];
      activeIndex = -1;
      pendingHighlight = 'none';
      return;
    }

    if (typeof items !== 'function') {
      const matching = query.trim() === '' ? items : items.filter((item) => settings.filter(item, query));

      options = orderByGroup(matching, settings.getGroup);
      status = 'ready';
      applyHighlight();
      return;
    }

    stopLoading();

    if (loadedQuery === query && status !== 'error') {
      applyHighlight();
      return;
    }

    if (reason === 'typing') {
      debounceTimer = setTimeout(() => load(items), settings.debounce);
      return;
    }

    if (reason === 'opening') {
      options = [];
    }

    load(items);
  }

  function load(itemSource: ComboItemSource<T>): void {
    controller?.abort();
    controller = new AbortController();

    const { signal } = controller;
    const forQuery = query;

    status = 'loading';
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(() => {
      loadingShown = true;
      renderAll();
    }, LOADING_DELAY_MS);

    renderAll();

    // Called at once (a sync source answers without a wait); a throw is a failed load.
    new Promise<readonly T[]>((resolve) => resolve(itemSource(forQuery, { signal })))
      .then(
        (items) => {
          if (signal.aborted) {
            return;
          }

          options = orderByGroup(items, settings.getGroup);
          loadedQuery = forQuery;
          finishLoading('ready');
          applyHighlight();
          renderAll();
          scrollToActive();
        },
        () => {
          if (signal.aborted) {
            return;
          }

          options = [];
          loadedQuery = null;
          finishLoading('error');
          renderAll();
        },
      );
  }

  function finishLoading(next: Status): void {
    status = next;
    loadingShown = false;
    clearTimeout(loadingTimer);
  }

  function stopLoading(): void {
    clearTimeout(debounceTimer);

    if (status === 'loading') {
      controller?.abort();
      finishLoading('ready');
    }
  }

  // --- open, close, highlight -------------------------------------------------------------------------------------

  function open(highlight: Highlight<T>): void {
    if (isOpen || settings.disabled) {
      return;
    }

    isOpen = true;
    query = '';
    pendingHighlight = highlight;
    refresh('opening');
    renderAll();
    scrollToActive();
  }

  function close(): void {
    if (!isOpen) {
      return;
    }

    isOpen = false;
    query = '';
    activeIndex = -1;
    typeahead = '';
    stopLoading();
    renderAll();
  }

  function applyHighlight(): void {
    activeIndex = highlightIndex(pendingHighlight);
    pendingHighlight = 'none';
  }

  function highlightIndex(highlight: Highlight<T>): number {
    const edge = (step: 1 | -1) => stepActive(options.length, isEnabled, -1, step);

    if (highlight === 'none') {
      return -1;
    }

    if (highlight === 'first') {
      return edge(1);
    }

    const target = typeof highlight === 'object' ? highlight.item : selected[0];
    const index = target === undefined ? -1 : options.findIndex((item) => same(item, target));

    if (index >= 0 && isEnabled(index)) {
      return index;
    }

    // A given item that is gone: no highlight; no pick among the options: the first or the last.
    if (typeof highlight === 'object') {
      return -1;
    }

    return edge(highlight === 'selectedOrLast' ? -1 : 1);
  }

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

  // The highlighted option into the popup's view, once the client has rendered it (in the next frame: a framework may
  // render later than `render` is called).
  function scrollToActive(): void {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      const id = activeIndex >= 0 ? optionId(activeIndex) : null;
      const option = id === null ? null : popup.querySelector(`[id="${id}"]`);

      option?.scrollIntoView({ block: 'nearest' });
    });
  }

  // --- picking ----------------------------------------------------------------------------------------------------

  function pick(index: number): void {
    const item = options[index];

    if (item === undefined || !isEnabled(index)) {
      return;
    }

    if (!settings.multiple) {
      const changed = !(selected.length === 1 && same(selected[0]!, item));

      selected = [item];
      close();
      syncInputText();

      if (changed) {
        settings.onChange?.(selected);
      }

      return;
    }

    selected = isSelected(item) ? selected.filter((each) => !same(each, item)) : [...selected, item];

    // The typed text is used up: the whole list again, the highlight still on the toggled option.
    if (query !== '') {
      input.value = '';
      query = '';
      pendingHighlight = { item };
      refresh('change');
    }

    renderAll();
    scrollToActive();
    settings.onChange?.(selected);
  }

  function remove(item: T): void {
    selected = selected.filter((each) => !same(each, item));
    renderAll();
    settings.onChange?.(selected);
  }

  // The input shows the picked item's label (single), else nothing.
  function syncInputText(): void {
    input.value = settings.multiple || selected[0] === undefined ? '' : settings.getLabel(selected[0]);
  }

  // --- events -----------------------------------------------------------------------------------------------------

  function onKeyDown(event: KeyboardEvent): void {
    if (settings.disabled || event.isComposing) {
      return;
    }

    const { key } = event;
    const handled = () => event.preventDefault();

    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        handled();

        if (event.altKey) {
          if (key === 'ArrowDown') {
            open('none');
          } else {
            close();
          }
        } else if (isOpen) {
          setActive(stepActive(options.length, isEnabled, activeIndex, key === 'ArrowDown' ? 1 : -1), true);
        } else {
          open(key === 'ArrowDown' ? 'selected' : 'selectedOrLast');
        }

        break;
      }

      case 'PageDown':
      case 'PageUp':
        if (isOpen) {
          handled();
          setActive(
            stepActive(options.length, isEnabled, activeIndex, key === 'PageDown' ? PAGE_STEP : -PAGE_STEP),
            true,
          );
        }

        break;

      case 'Home':
      case 'End':
        // An editable input keeps them for its caret.
        if (!settings.editable) {
          handled();
          open('none');
          setActive(stepActive(options.length, isEnabled, -1, key === 'Home' ? 1 : -1), true);
        }

        break;

      case 'ArrowLeft':
      case 'ArrowRight':
        // A select has no caret to move. With Alt they are the browser's (Back, Forward).
        if (!settings.editable && !event.altKey) {
          handled();
        }

        break;

      case 'Enter':
        if (isOpen) {
          handled();

          if (activeIndex >= 0) {
            pick(activeIndex);
          } else {
            close();
          }
        } else if (!settings.editable) {
          handled();
          open('selected');
        }

        break;

      case ' ':
        if (!settings.editable) {
          handled();

          if (typeahead !== '') {
            typeAhead(key);
          } else if (isOpen && activeIndex >= 0) {
            pick(activeIndex);
          } else {
            open('selected');
          }
        }

        break;

      case 'Escape':
        if (isOpen) {
          handled();
          close();
        } else if (settings.editable && input.value !== '') {
          handled();
          input.value = '';
        }

        break;

      case 'Tab':
        close();
        break;

      case 'Backspace': {
        const last = selected.at(-1);

        if (settings.multiple && input.value === '' && last !== undefined) {
          handled();
          remove(last);
        }

        break;
      }

      default:
        if (!settings.editable && key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          handled();
          typeAhead(key);
        }
    }
  }

  function typeAhead(key: string): void {
    clearTimeout(typeaheadTimer);
    typeahead += key;
    typeaheadTimer = setTimeout(() => (typeahead = ''), TYPEAHEAD_MS);
    open('selected');

    // The same letter again and again goes through the options with it, like a native select.
    const text = /^(.)\1*$/su.test(typeahead) ? typeahead[0]! : typeahead;
    const labels = options.map((item) => settings.getLabel(item));
    const index = matchByPrefix(labels, isEnabled, activeIndex, text);

    if (index >= 0) {
      setActive(index, true);
    }
  }

  function onInput(): void {
    if (!settings.editable || settings.disabled) {
      return;
    }

    isOpen = true;
    query = input.value;
    pendingHighlight = 'first';
    refresh('typing');
    renderAll();
  }

  function onClick(): void {
    if (settings.disabled) {
      return;
    }

    if (!isOpen) {
      open('selected');
    } else if (!settings.editable) {
      close();
    }
  }

  // Leaving the input: the popup closes, and unpicked text goes back to the pick's label (an emptied input clears a
  // single pick).
  function onBlur(): void {
    close();

    if (!settings.editable) {
      return;
    }

    if (!settings.multiple && input.value.trim() === '' && selected.length > 0) {
      selected = [];
      renderAll();
      settings.onChange?.(selected);
    }

    syncInputText();
  }

  // A press in the popup keeps the focus in the input.
  function keepFocus(event: Event): void {
    event.preventDefault();
  }

  // --- rendering --------------------------------------------------------------------------------------------------

  function currentState(): ComboState<T> {
    const loading = status === 'loading' && loadingShown;
    const error = status === 'error';

    return Object.freeze({
      // Nothing to show without options, a status or typed text (then the client says "No matches").
      open: isOpen && (options.length > 0 || loading || error || (query.trim() !== '' && !tooShort())),
      query,
      options,
      activeIndex,
      selected,
      loading,
      error,
      multiple: settings.multiple,
      disabled: settings.disabled,
      listboxId,
      optionId,
      isSelected,
      isDisabled,
      getLabel,
      getGroup,
    });
  }

  function renderAll(): void {
    state = currentState();
    input.setAttribute('aria-expanded', String(state.open));
    settings.render?.(state, combo);

    for (const listener of listeners) {
      listener(state);
    }

    showPopup(state.open);
    linkAria();

    // Again once a framework has rendered (it may render later than `render` is called).
    cancelAnimationFrame(linkFrame);
    linkFrame = requestAnimationFrame(linkAria);
  }

  // The input's `aria-controls` (the listbox) and `aria-activedescendant` (the highlighted option): the client's
  // elements, found by their ids inside the popup. By element reference where the browser has it: it reaches from an
  // input inside a shadow root (a field component's) out to the options. Else by id, which only works in one tree.
  function linkAria(): void {
    const find = (id: string) => popup.querySelector<HTMLElement>(`[id="${id}"]`);
    const listbox = find(listboxId);
    const option = state.open && activeIndex >= 0 ? find(optionId(activeIndex)) : null;

    if (ELEMENT_REFERENCES) {
      input.ariaControlsElements = listbox === null ? null : [listbox];
      input.ariaActiveDescendantElement = option;
      return;
    }

    setOrRemove(input, 'aria-controls', listbox?.id ?? null);
    setOrRemove(input, 'aria-activedescendant', option?.id ?? null);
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

  // A chevron's open: the focus goes into the input, whose blur closes the popup again.
  function openByClient(): void {
    if (!settings.disabled) {
      input.focus({ preventScroll: true });
      open('selected');
    }
  }

  // --- the combo --------------------------------------------------------------------------------------------------

  // Before the first render: `render` gets it.
  const combo: Combo<T> = {
    get state() {
      return state;
    },

    popupContainer: popup,

    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },

    open: openByClient,
    close,

    toggle() {
      if (isOpen) {
        close();
      } else {
        openByClient();
      }
    },

    highlight(index) {
      if (index < 0 || (index < options.length && isEnabled(index))) {
        setActive(index, false);
      }
    },

    pick,
    remove,

    setSelected(items) {
      selected = [...items];
      syncInputText();
      renderAll();
    },

    update(given) {
      const before = settings;

      settings = withDefaults(given, settings);

      if (given.items !== undefined && given.items !== before.items) {
        loadedQuery = null;
        stopLoading();

        if (isOpen) {
          pendingHighlight = activeIndex >= 0 ? { item: options[activeIndex]! } : 'none';
          refresh('change');
        } else {
          options = [];
        }
      }

      applySettings();

      if (given.multiple !== undefined && given.multiple !== before.multiple) {
        syncInputText();
      }

      renderAll();
    },

    destroy() {
      stopLoading();
      clearTimeout(typeaheadTimer);
      cancelAnimationFrame(scrollFrame);
      cancelAnimationFrame(linkFrame);
      listeners.clear();

      if (ELEMENT_REFERENCES) {
        input.ariaControlsElements = null;
        input.ariaActiveDescendantElement = null;
      }

      showPopup(false);

      input.removeEventListener('keydown', onKeyDown);
      input.removeEventListener('input', onInput);
      input.removeEventListener('click', onClick);
      input.removeEventListener('blur', onBlur);
      popup.removeEventListener('pointerdown', keepFocus);

      for (const [name, value] of savedAttributes) {
        setOrRemove(input, name, value);
      }

      input.readOnly = savedReadOnly;
      removeStyle(anchor, 'anchor-name');
      removeStyle(popup, 'position-anchor');
      popup.removeAttribute('popover');
      popup.removeAttribute('data-combo-popup');
    },
  };

  applySettings();
  syncInputText();
  renderAll();

  return combo;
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
