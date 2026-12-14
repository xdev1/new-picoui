import type { UiTheme } from '../../api/theme.js';

export { themedStyleSheet };

// One stylesheet per source and theme, shared by every field of that theme.
const sheets = new WeakMap<UiTheme, Map<string, CSSStyleSheet>>();

/**
 * A stylesheet source with the theme's values put into its `var(--param-…)` placeholders (`--param-border-color` is
 * `borderColor`): no custom property at run time. An unknown placeholder throws: a typo would else go unnoticed.
 */
function themedStyleSheet(css: string, theme: UiTheme): CSSStyleSheet {
  let byCss = sheets.get(theme);

  if (byCss === undefined) {
    byCss = new Map();
    sheets.set(theme, byCss);
  }

  let sheet = byCss.get(css);

  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css.replaceAll(/var\(--param-([a-z-]+)\)/g, (_, name: string) => {
      const key = name.replaceAll(
        /-([a-z])/g,
        (_match, letter: string) => letter.toUpperCase(),
      ) as keyof UiTheme;

      if (!(key in theme)) {
        throw new Error(`Unknown theme value: --param-${name}`);
      }

      return theme[key];
    }));
    byCss.set(css, sheet);
  }

  return sheet;
}
