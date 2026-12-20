import type { UiTheme } from '../../../api/theme.js';
import { themedCss } from '../stylesheet.js';

export { getPopupStyleText, getPopupTheme };

// A theme's stylesheet and its number: the popup carries the number (`data-theme`), so popups with different themes
// can share one document. One per look (themes with the same values for the popup are one), shared by every popup
// with it.
type PopupTheme = { readonly sheet: CSSStyleSheet; readonly number: number };

// The selection mark's tick, as a mask: only its shape counts.
const tickIcon = `url("data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'><path d='M5 12l5 5l10 -10'/></svg>`,
  )
}")`;

const popupThemes = new Map<string, PopupTheme>();

function getPopupTheme(theme: UiTheme): PopupTheme {
  const text = themedCss(CSS, theme);
  let result = popupThemes.get(text);

  if (result === undefined) {
    const number = popupThemes.size + 1;
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(styleTextOf(text, number));
    result = { sheet, number };
    popupThemes.set(text, result);
  }

  return result;
}

// Our CSS with the theme's values put in (each `var(--param-…)` replaced by the value of its key of the package's
// theme, before the browser sees the CSS), scoped to the theme's number.
function getPopupStyleText(theme: UiTheme, number: number): string {
  return styleTextOf(themedCss(CSS, theme), number);
}

function styleTextOf(body: string, number: number): string {
  return `.combo-popup[data-theme='${number}'] {${body}}`;
}

// The popup container's look and its content's (the placement is `styles.ts`'s). Its own `max-height` within the
// room beside the anchor; it scrolls. The selection mark: a tick before a picked option, drawn as a mask in the
// accent; an option that is not picked keeps its room, so the options line up.
const CSS = /* css */ `
  max-height: 20.5em;
  margin-block: 4px;
  padding: 3px;
  overflow-y: auto;
  overscroll-behavior: none;
  border: 1px solid var(--param-border-color);
  border-radius: var(--param-border-radius);
  background-color: var(--param-field-background-color);
  color: var(--param-field-text-color);
  box-shadow: var(--param-popup-box-shadow);
  font-family: inherit;
  font-size: var(--param-font-size);
  line-height: 1.4;

  & .combo-popup__listbox[hidden],
  & .combo-popup__status[hidden] {
    display: none;
  }

  & .combo-popup__group-label {
    padding: 0.5em 0.5em 0.125em;
    color: var(--param-muted-text-color);
    font-size: 0.85em;
    font-weight: 600;
  }

  & .combo-popup__option {
    display: flex;
    align-items: center;
    gap: 0.375em;
    padding: 0.25em 0.5em;
    border-radius: var(--param-border-radius);
    cursor: pointer;
    user-select: none;

    &[data-active] {
      background-color: var(--param-hover-background-color);
    }

    &[aria-disabled='true'] {
      color: light-dark(#adb5bd, #5c5f66);
      cursor: default;
    }
  }

  & .combo-popup__option-content {
    flex: 1 1 auto;
    min-width: 0;
  }

  & .combo-popup__selection-mark {
    position: relative;
    order: -1;
    flex: none;
    width: 1em;
    height: 1em;
  }

  & [aria-selected='true'] > .combo-popup__selection-mark::after {
    content: '';
    position: absolute;
    inset: 0;
    mask-image: ${tickIcon};
    mask-position: center;
    mask-size: contain;
    mask-repeat: no-repeat;
    background-color: var(--param-accent-color);
  }

  & .combo-popup__status {
    padding: 0.375em 0.5em;
    color: var(--param-muted-text-color);
  }
`;
