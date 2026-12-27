import type { Theme } from '../../../api/common/theme.js';
import { themedCss } from '../stylesheet.js';

export { getPopupStyleText, getPopupTheme };

// A theme's stylesheet and its number: the popups carry the number (`data-theme`), so menus with different themes can
// share one document. One per look (themes with the same values for the menu are one), shared by every menu with it.
type PopupTheme = { readonly sheet: CSSStyleSheet; readonly number: number };

// An SVG's shape as a CSS image, for a mask: only its shape counts.
const svgUrl = (shape: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${shape}</svg>`)
  }")`;

const stroke = `fill='none' stroke='black' stroke-linecap='round' stroke-linejoin='round'`;

// The menu's own icons, each drawn as a mask in a color of the theme.
const checkIcon = svgUrl(`<path d='M5 12l5 5l10 -10' ${stroke} stroke-width='2.5'/>`);
const radioIcon = svgUrl(`<circle cx='12' cy='12' r='4.5'/>`);
const arrowIcon = svgUrl(`<path d='M9 6l6 6l-6 6' ${stroke} stroke-width='2'/>`);
const itemMenuIcon = svgUrl(`<path d='M5 12h.01M12 12h.01M19 12h.01' ${stroke} stroke-width='3'/>`);

const popupThemes = new Map<string, PopupTheme>();

function getPopupTheme(theme: Theme): PopupTheme {
  const body = themedCss(css, theme);
  let result = popupThemes.get(body);

  if (result === undefined) {
    const number = popupThemes.size + 1;
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(styleTextOf(body, number));
    result = { sheet, number };
    popupThemes.set(body, result);
  }

  return result;
}

// Our CSS with the theme's values put in (each `var(--ui-…)` replaced by the value of its key of the package's
// theme, before the browser sees the CSS), scoped to the theme's number.
function getPopupStyleText(theme: Theme, number: number): string {
  return styleTextOf(themedCss(css, theme), number);
}

function styleTextOf(body: string, number: number): string {
  return `.menu-popup[data-theme='${number}'] {${body}}${positionTries}`;
}

// A child menu (a submenu, an item menu) opens beside its item, like a desktop's menus: on its right, its first item
// level with the item, else on its left; else upwards, its last item level with it, on the right, else on the left;
// only without room on both sides below the item, else above it, its end at the item's end (over the parent's
// items); with room nowhere, beside its item and cut to its room (the placement's `--menu-popup-squeeze`). Global names (`@position-try` is not
// nested), the same for every theme.
const positionTries = /* css */ `
  @position-try --menu-popup-up {
    position-area: span-block-start inline-end;
    margin: 0;
    margin-block-end: -6px;
    margin-inline-start: 4px;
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
const css = /* css */ `
  min-width: 9em;
  /* The window's: beside its anchor the placement cuts a menu to its room, at a point only this does. */
  max-height: calc(100dvh - 16px);
  margin: 4px;
  padding: 5px;
  overflow-y: auto;
  overscroll-behavior: none;
  border: 1px solid var(--ui-border-color);
  border-radius: var(--ui-popup-border-radius);
  background-color: var(--ui-field-background-color);
  color: var(--ui-field-text-color);
  box-shadow: var(--ui-popup-box-shadow);
  font-family: inherit;
  font-size: var(--ui-font-size);
  line-height: 1.4;
  outline: none;

  &[data-placement^='right'] {
    margin: -6px 4px;
  }

  /* Not a sheet: this rule is more specific than the sheet's, whose place it would take. */
  &[data-child][data-placement='right-start']:not([data-sheet]) {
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
    border-radius: 12px 12px 0 0;
    box-shadow: 0 0 0 100vmax rgb(0 0 0 / 32%);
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
    mask-image: ${arrowIcon};
    mask-position: center;
    mask-size: contain;
    mask-repeat: no-repeat;
    background-color: var(--ui-muted-text-color);
    scale: -1 1;
  }

  & .menu-popup__section-label {
    padding: 0.5em 0.735em 0.125em;
    color: var(--ui-muted-text-color);
    font-size: 0.85em;
    font-weight: 600;
  }

  & .menu-popup__header {
    margin: 0 -5px 5px;
    padding: 0 5px;
    border-bottom: 1px solid var(--ui-divider-color);
  }

  & .menu-popup__separator {
    height: 0;
    margin: 5px -5px;
    border-block-start: 1px solid var(--ui-divider-color);
  }

  & .menu-popup__item {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 0.5em;
    padding: 0.35em 0.625em;
    border-radius: var(--ui-border-radius);
    cursor: pointer;
    user-select: none;

    &[data-active],
    &[aria-expanded='true'] {
      background-color: var(--ui-hover-background-color);
    }

    &[data-danger] {
      color: var(--ui-danger-color);
    }

    &[aria-disabled='true'] {
      color: light-dark(#adb5bd, #5c5f66);
      cursor: default;
    }
  }

  &:focus-visible .menu-popup__item[data-active] {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: -2px;
  }

  &[data-icons] .menu-popup__item {
    grid-template-columns: 1em 1fr auto;
  }

  &[data-marks] .menu-popup__item {
    grid-template-columns: 1em 1fr auto;
    padding-inline-start: 0.375em;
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
    color: var(--ui-muted-text-color);
  }

  /* A danger item's icon and a disabled one's have their item's color. */
  & .menu-popup__item:is([data-danger], [aria-disabled='true']) .menu-popup__icon {
    color: inherit;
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
    color: var(--ui-muted-text-color);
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
    color: var(--ui-muted-text-color);
    font-size: 0.85em;
  }

  & .menu-popup__shortcut {
    font: inherit;
  }

  & .menu-popup__item-menu-button {
    width: 1.5em;
    height: 1.5em;
    margin-block: -0.25em;
    border-radius: var(--ui-border-radius);
    mask-image: ${itemMenuIcon};
    mask-position: center;
    mask-size: 1.15em;
    mask-repeat: no-repeat;
    background-color: var(--ui-muted-text-color);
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
    background-color: var(--ui-hover-background-color);
  }

  & .menu-popup__arrow {
    mask-image: ${arrowIcon};
    background-color: var(--ui-muted-text-color);
  }

  /* The marks of the checked items, in the accent: a tick and a dot. */
  & .menu-popup__item[role='menuitemcheckbox'][aria-checked='true'] > .menu-popup__mark::after {
    content: '';
    mask-image: ${checkIcon};
    background-color: var(--ui-accent-color);
  }

  & .menu-popup__item[role='menuitemradio'][aria-checked='true'] > .menu-popup__mark::after {
    content: '';
    mask-image: ${radioIcon};
    background-color: var(--ui-accent-color);
  }
`;
