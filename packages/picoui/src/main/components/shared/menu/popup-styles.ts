import type { MenuTheme } from './types.js';

export { getPopupStyleText, getPopupTheme };

// A theme's stylesheet and its number: the popups carry the number (`data-theme`), so menus with different themes can
// share one document. One per theme, shared by every menu with it.
type PopupTheme = { readonly sheet: CSSStyleSheet; readonly number: number };

// The marks of checkbox and radio items, each checked and unchecked: their theme keys' prefix, and the item that has it.
const MARKS = [
  { prefix: 'checkboxMark', selector: `[role='menuitemcheckbox'][aria-checked='true']` },
  { prefix: 'checkboxMarkUnchecked', selector: `[role='menuitemcheckbox'][aria-checked='false']` },
  { prefix: 'radioMark', selector: `[role='menuitemradio'][aria-checked='true']` },
  { prefix: 'radioMarkUnchecked', selector: `[role='menuitemradio'][aria-checked='false']` },
] as const;

const popupThemes = new Map<string, PopupTheme>();

function getPopupTheme(theme: MenuTheme): PopupTheme {
  const key = JSON.stringify(theme);
  let result = popupThemes.get(key);

  if (result === undefined) {
    const number = popupThemes.size + 1;
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(getPopupStyleText(theme, number));
    result = { sheet, number };
    popupThemes.set(key, result);
  }

  return result;
}

// Our CSS with the theme's values put in: each `var(--param-…)` is replaced by its value (`item-icon-color` is
// `itemIconColor`) before the browser sees the CSS, so the menu has no custom properties.
function getPopupStyleText(theme: MenuTheme, number: number): string {
  const body = (CSS + MARKS.map(({ prefix, selector }) => markCss(theme, prefix, selector)).join('')).replace(
    /var\(--param-([a-z-]+)\)/g,
    (_, name: string) => {
      const key = name.replace(/-([a-z])/g, (_dash, letter: string) => letter.toUpperCase());

      return theme[key as keyof MenuTheme];
    },
  );

  return `.menu-popup[data-theme='${number}'] {${body}}${POSITION_TRIES}`;
}

// A mark's two layers: each its icon as a mask in its color, the secondary one (`::before`) behind the main one
// (`::after`); a layer without an icon is not drawn (a mask of `none` would fill the whole square).
function markCss(theme: MenuTheme, prefix: (typeof MARKS)[number]['prefix'], selector: string): string {
  const layer = (pseudo: string, part: string) => {
    const icon = theme[`${prefix}${part}Icon` as keyof MenuTheme];
    const name = `${prefix}${part}`.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

    return icon === 'none' ? '' : /* css */ `
  & .menu-popup__item${selector} > .menu-popup__mark::${pseudo} {
    content: '';
    mask-image: var(--param-${name}-icon);
    background-color: var(--param-${name}-color);
  }
`;
  };

  return layer('before', 'Secondary') + layer('after', '');
}

// A child menu (a submenu, an item menu) opens beside its item, like a desktop's menus: on its right, its first item
// level with the item, else on its left; else upwards, its last item level with it, on the right, else on the left;
// only without room on both sides below the item, else above it, its end at the item's end (over the parent's
// items); with room nowhere, beside its item and cut to its room (the placement's `--menu-popup-squeeze`). Global names (`@position-try` is not
// nested), the same for every theme.
const POSITION_TRIES = /* css */ `
  @position-try --menu-popup-up {
    position-area: span-block-start inline-end;
    margin: 0;
    margin-block-end: -4px;
    margin-inline-start: 2px;
  }

  @position-try --menu-popup-below {
    position-area: block-end span-inline-start;
    margin: 0;
    margin-block-start: 4px;
  }

  @position-try --menu-popup-above {
    position-area: block-start span-inline-start;
    margin: 0;
    margin-block-end: 4px;
  }
`;

// A sheet (`data-sheet`): at the bottom of the window, as wide as it, at most 85% of its height (it scrolls), not at
// its anchor (`position: fixed`); the page dimmed by its shadow (a popover has no backdrop; a pointer down there
// closes it); it slides up. A child sheet lies over its parent, which is hidden meanwhile (`data-covered`). Its rows
// are 44px, for a finger.
// The popup's look and its items' (the placement is `styles.ts`'s): an item is a grid row of the mark, the icon, the
// label and the end (the detail, the shortcut or the submenu's arrow); the mark's and the icon's columns only when an
// item of the popup has one (`data-marks`, `data-icons`). The ⋯ of an item with a menu of its own shows on hover, on the
// highlighted item, while its menu is open, and always without hover (a touch screen). A submenu (`right-…`) has its first item level with its
// parent's item. The focus is on the popup: the highlighted item shows it while it came from the keyboard.
const CSS = /* css */ `
  min-width: var(--param-min-width);
  max-height: var(--param-max-height);
  margin: 4px;
  padding: 3px;
  overflow-y: auto;
  overscroll-behavior: none;
  border: 1px solid var(--param-border-color);
  border-radius: var(--param-border-radius);
  background-color: var(--param-background-color);
  color: var(--param-text-color);
  box-shadow: var(--param-box-shadow);
  font-family: var(--param-font-family);
  font-size: var(--param-font-size);
  line-height: 1.4;
  outline: none;

  &[data-placement^='right'] {
    margin: -4px 2px;
  }

  &[data-child][data-placement='right-start'] {
    position-area: span-block-end inline-end;
    position-try-order: normal;
    position-try-fallbacks:
      flip-inline,
      --menu-popup-up,
      --menu-popup-up flip-inline,
      --menu-popup-below,
      --menu-popup-above,
      --menu-popup-squeeze;
  }

  &[data-sheet] {
    position: fixed;
    inset: auto 0 0;
    position-area: none;
    position-try-fallbacks: none;
    position-visibility: always;
    width: auto;
    min-width: 0;
    max-height: 85dvh;
    margin: 0;
    padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
    border: 0;
    border-radius: var(--param-sheet-border-radius) var(--param-sheet-border-radius) 0 0;
    box-shadow: 0 0 0 100vmax var(--param-sheet-backdrop-color);
    transition: translate 200ms ease-out;

    @starting-style {
      translate: 0 100%;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  &[data-sheet][data-covered] {
    visibility: hidden;
  }

  &[data-sheet] .menu-popup__item {
    min-height: 44px;
  }

  & .menu-popup__item[data-back] .menu-popup__label {
    display: flex;
    align-items: center;
    gap: 0.5em;
  }

  & .menu-popup__back-icon {
    width: 1em;
    height: 1em;
    mask-image: var(--param-submenu-arrow-icon);
    mask-position: center;
    mask-size: contain;
    mask-repeat: no-repeat;
    background-color: var(--param-submenu-arrow-color);
    scale: -1 1;
  }

  & .menu-popup__section-label {
    padding: 0.5em 0.5em 0.125em;
    color: var(--param-section-text-color);
    font-size: 0.85em;
    font-weight: 600;
  }

  & .menu-popup__separator {
    height: 1px;
    margin: 3px -3px;
    background-color: var(--param-separator-color);
  }

  & .menu-popup__item {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 0.5em;
    padding: 0.25em 0.5em;
    border-radius: var(--param-item-border-radius);
    cursor: pointer;
    user-select: none;

    &[data-active],
    &[aria-expanded='true'] {
      background-color: var(--param-item-active-background-color);
    }

    &[data-danger] {
      color: var(--param-item-danger-text-color);
    }

    &[aria-disabled='true'] {
      color: var(--param-item-disabled-text-color);
      cursor: default;
    }
  }

  &:focus-visible .menu-popup__item[data-active] {
    outline: 2px solid var(--param-item-focus-ring-color);
    outline-offset: -2px;
  }

  &[data-icons] .menu-popup__item {
    grid-template-columns: 1em 1fr auto;
  }

  &[data-marks] .menu-popup__item {
    grid-template-columns: 1em 1fr auto;
    padding-inline-start: 0.25em;
  }

  &[data-marks][data-icons] .menu-popup__item {
    grid-template-columns: 1em 1em 1fr auto;
  }

  & .menu-popup__mark,
  & .menu-popup__icon,
  & .menu-popup__arrow {
    position: relative;
    width: 1em;
    height: 1em;
  }

  & .menu-popup__mark::before,
  & .menu-popup__mark::after {
    position: absolute;
    inset: 0;
    mask-position: center;
    mask-size: contain;
    mask-repeat: no-repeat;
  }

  & .menu-popup__arrow {
    mask-position: center;
    mask-size: contain;
    mask-repeat: no-repeat;
  }

  & .menu-popup__icon {
    color: var(--param-item-icon-color);
  }

  & .menu-popup__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  & .menu-popup__text {
    display: grid;
    min-width: 0;
  }

  & .menu-popup__description {
    overflow: hidden;
    color: var(--param-detail-text-color);
    font-size: 0.85em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  & .menu-popup__item[aria-disabled='true'] .menu-popup__description {
    color: inherit;
  }

  & .menu-popup__end {
    display: flex;
    align-items: center;
    gap: 0.75em;
    color: var(--param-detail-text-color);
    font-size: 0.85em;
  }

  & .menu-popup__shortcut {
    font: inherit;
  }

  & .menu-popup__item-menu-button {
    width: 1.5em;
    height: 1.5em;
    margin-block: -0.25em;
    border-radius: var(--param-item-border-radius);
    mask-image: var(--param-item-menu-button-icon);
    mask-position: center;
    mask-size: 1.15em;
    mask-repeat: no-repeat;
    background-color: var(--param-item-menu-button-color);
    visibility: hidden;
    cursor: pointer;
  }

  & .menu-popup__item:hover .menu-popup__item-menu-button,
  & .menu-popup__item[data-active] .menu-popup__item-menu-button,
  & .menu-popup__item[data-item-menu-open] .menu-popup__item-menu-button {
    visibility: visible;
  }

  @media (hover: none) {
    & .menu-popup__item-menu-button {
      visibility: visible;
    }
  }

  & .menu-popup__item[data-item-menu-open] {
    background-color: var(--param-item-active-background-color);
  }

  & .menu-popup__arrow {
    mask-image: var(--param-submenu-arrow-icon);
    background-color: var(--param-submenu-arrow-color);
  }
`;
