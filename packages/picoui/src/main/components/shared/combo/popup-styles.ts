import { constant } from '../utils.js';
import type { ComboSelectionMarkPosition, ComboTheme } from './types.js';

export { getPopupStyleText, getPopupTheme };

// A theme's stylesheet and its number: the popup carries the number (`data-theme`), so popups with different themes
// can share one document. One per theme, shared by every popup with it.
type PopupTheme = { readonly sheet: CSSStyleSheet; readonly number: number };

// The selection mark's position as CSS: its `order` beside the content (`0`) and its `display`.
const POSITIONS = constant(
  {
    start: { order: '-1', display: 'block' },
    end: { order: '1', display: 'block' },
    none: { order: '0', display: 'none' },
  } as const satisfies Record<ComboSelectionMarkPosition, { order: string; display: string }>,
);

const popupThemes = new Map<string, PopupTheme>();

function getPopupTheme(theme: ComboTheme): PopupTheme {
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

// Our CSS with the values put in: each `var(--param-…)` is replaced by its value (`selection-mark-color` is
// `selectionMarkColor`) before the browser sees the CSS, so the popup has no custom properties.
function getPopupStyleText(theme: ComboTheme, number: number): string {
  const values = cssValues(theme);

  const body = CSS.replace(/var\(--param-([a-z-]+)\)/g, (_, name: string) => {
    const key = name.replace(/-([a-z])/g, (_dash, letter: string) => letter.toUpperCase());

    return values[key] ?? '';
  });

  return `.combo-popup[data-theme='${number}'] {${body}}`;
}

// The theme's values, its optional keys filled from their single mode's, and what the CSS needs beyond them: the
// positions as `order` and `display`, and `display: none` for a layer without an icon (a mask of `none` would show
// the whole square).
function cssValues(theme: ComboTheme): Readonly<Record<string, string>> {
  const multiplePosition = theme.selectionMarkMultiplePosition ?? theme.selectionMarkPosition;
  const multipleIcon = theme.selectionMarkMultipleIcon ?? theme.selectionMarkIcon;
  const multipleSecondaryIcon = theme.selectionMarkMultipleSecondaryIcon ?? theme.selectionMarkSecondaryIcon;
  const layer = (icon: string) => (icon === 'none' ? 'none' : 'block');

  return {
    ...theme,
    optionSelectedActiveBackgroundColor: theme.optionSelectedActiveBackgroundColor
      ?? theme.optionActiveBackgroundColor,
    selectionMarkOrder: POSITIONS[theme.selectionMarkPosition].order,
    selectionMarkDisplay: POSITIONS[theme.selectionMarkPosition].display,
    selectionMarkLayerDisplay: layer(theme.selectionMarkIcon),
    selectionMarkSecondaryLayerDisplay: layer(theme.selectionMarkSecondaryIcon),
    selectionMarkMultipleOrder: POSITIONS[multiplePosition].order,
    selectionMarkMultipleDisplay: POSITIONS[multiplePosition].display,
    selectionMarkMultipleIcon: multipleIcon,
    selectionMarkMultipleColor: theme.selectionMarkMultipleColor ?? theme.selectionMarkColor,
    selectionMarkMultipleLayerDisplay: layer(multipleIcon),
    selectionMarkMultipleSecondaryIcon: multipleSecondaryIcon,
    selectionMarkMultipleSecondaryColor: theme.selectionMarkMultipleSecondaryColor
      ?? theme.selectionMarkSecondaryColor,
    selectionMarkMultipleSecondaryLayerDisplay: layer(multipleSecondaryIcon),
    selectionMarkMultipleUnselectedLayerDisplay: layer(theme.selectionMarkMultipleUnselectedIcon),
    selectionMarkMultipleUnselectedSecondaryLayerDisplay: layer(theme.selectionMarkMultipleUnselectedSecondaryIcon),
  };
}

// The popup container's look and its content's (the placement is `styles.ts`'s). Its own `max-height` within the
// room beside the anchor; it scrolls. The selection mark: two layers, each an icon as a mask in its color, the
// secondary one (`::before`) behind the main one (`::after`). The listbox says the mode (`aria-multiselectable`).
const CSS = /* css */ `
  max-height: min(var(--param-max-height), 100%);
  margin-block: 4px;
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

  & .combo-popup__listbox[hidden],
  & .combo-popup__status[hidden] {
    display: none;
  }

  & .combo-popup__group-label {
    padding: 0.5em 0.5em 0.125em;
    color: var(--param-group-text-color);
    font-size: 0.85em;
    font-weight: 600;
  }

  & .combo-popup__option {
    display: flex;
    align-items: center;
    gap: 0.375em;
    padding: 0.25em 0.5em;
    border-radius: var(--param-option-border-radius);
    cursor: pointer;
    user-select: none;

    &[data-active] {
      background-color: var(--param-option-active-background-color);
    }

    &[aria-selected='true'] {
      background-color: var(--param-option-selected-background-color);
      color: var(--param-option-selected-text-color);
      font-weight: var(--param-option-selected-font-weight);
    }

    &[aria-selected='true'][data-active] {
      background-color: var(--param-option-selected-active-background-color);
    }

    &[aria-disabled='true'] {
      color: var(--param-option-disabled-text-color);
      cursor: default;
    }
  }

  & .combo-popup__option-content {
    flex: 1 1 auto;
    min-width: 0;
  }

  & .combo-popup__selection-mark {
    position: relative;
    flex: none;
    width: 1em;
    height: 1em;

    &::before,
    &::after {
      content: '';
      position: absolute;
      inset: 0;
      mask-position: center;
      mask-size: contain;
      mask-repeat: no-repeat;
    }
  }

  & .combo-popup__listbox[aria-multiselectable='false'] .combo-popup__selection-mark {
    order: var(--param-selection-mark-order);
    display: var(--param-selection-mark-display);
  }

  & .combo-popup__listbox[aria-multiselectable='false'] [aria-selected='false'] > .combo-popup__selection-mark {
    visibility: hidden;
  }

  & .combo-popup__listbox[aria-multiselectable='false'] [aria-selected='true'] > .combo-popup__selection-mark {
    &::before {
      display: var(--param-selection-mark-secondary-layer-display);
      mask-image: var(--param-selection-mark-secondary-icon);
      background-color: var(--param-selection-mark-secondary-color);
    }

    &::after {
      display: var(--param-selection-mark-layer-display);
      mask-image: var(--param-selection-mark-icon);
      background-color: var(--param-selection-mark-color);
    }
  }

  & .combo-popup__listbox[aria-multiselectable='true'] .combo-popup__selection-mark {
    order: var(--param-selection-mark-multiple-order);
    display: var(--param-selection-mark-multiple-display);
  }

  & .combo-popup__listbox[aria-multiselectable='true'] [aria-selected='true'] > .combo-popup__selection-mark {
    &::before {
      display: var(--param-selection-mark-multiple-secondary-layer-display);
      mask-image: var(--param-selection-mark-multiple-secondary-icon);
      background-color: var(--param-selection-mark-multiple-secondary-color);
    }

    &::after {
      display: var(--param-selection-mark-multiple-layer-display);
      mask-image: var(--param-selection-mark-multiple-icon);
      background-color: var(--param-selection-mark-multiple-color);
    }
  }

  & .combo-popup__listbox[aria-multiselectable='true'] [aria-selected='false'] > .combo-popup__selection-mark {
    &::before {
      display: var(--param-selection-mark-multiple-unselected-secondary-layer-display);
      mask-image: var(--param-selection-mark-multiple-unselected-secondary-icon);
      background-color: var(--param-selection-mark-multiple-unselected-secondary-color);
    }

    &::after {
      display: var(--param-selection-mark-multiple-unselected-layer-display);
      mask-image: var(--param-selection-mark-multiple-unselected-icon);
      background-color: var(--param-selection-mark-multiple-unselected-color);
    }
  }

  & .combo-popup__status {
    padding: 0.375em 0.5em;
    color: var(--param-status-text-color);
  }
`;
