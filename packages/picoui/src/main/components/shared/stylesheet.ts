import type { UiTheme } from '../../api/theme.js';
import type { ThemedStyles } from './component.js';

export { themedCss, themedStyleSheet, themedStyles };

// One stylesheet per source and theme, shared by every field of that theme.
const sheets = new WeakMap<UiTheme, Map<string, CSSStyleSheet>>();

// A theme's key by its placeholder's name (`border-color` is `borderColor`). An unknown one throws: a typo would else
// go unnoticed.
function keyOf(name: string, theme: UiTheme): keyof UiTheme {
  const key = name.replaceAll(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());

  if (!(key in theme)) {
    throw new Error(`Unknown theme value: --param-${name}`);
  }

  return key as keyof UiTheme;
}

/**
 * A stylesheet source with the theme's values put into its `var(--param-…)` placeholders (`--param-border-color` is
 * `borderColor`), as text: no custom property at run time. An unknown placeholder throws.
 *
 * Rules for one value of a choice of the theme (an enum, e.g. `errorPlacement`) are in a block
 * `@supports (--param-error-placement: overlay) { … }`: valid CSS for the tooling, decided here, before the browser
 * sees it (the block applies always, or never).
 */
function themedCss(css: string, theme: UiTheme): string {
  const decided = css.replaceAll(
    /@supports \(--param-([a-z-]+): ([a-z-]+)\)/g,
    (_, name: string, value: string) => (theme[keyOf(name, theme)] === value ? '@media all' : '@media not all'),
  );

  return decided.replaceAll(/var\(--param-([a-z0-9-]+)\)/g, (_, name: string) => theme[keyOf(name, theme)]);
}

/** The stylesheet of a source for a theme (`themedCss`): one per source and theme. */
function themedStyleSheet(css: string, theme: UiTheme): CSSStyleSheet {
  let byCss = sheets.get(theme);

  if (byCss === undefined) {
    byCss = new Map();
    sheets.set(theme, byCss);
  }

  let sheet = byCss.get(css);

  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(themedCss(css, theme));
    byCss.set(css, sheet);
  }

  return sheet;
}

/** A stylesheet source as a component's styles (`ThemedStyles`): its stylesheet per theme. */
function themedStyles(source: string): ThemedStyles {
  return { source, styleSheet: (theme) => themedStyleSheet(source, theme) };
}
