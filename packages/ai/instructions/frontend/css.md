# CSS conventions

- No CSS custom properties (`--…`) in a component package: it neither defines nor requires any.
  - Values come from the package's theme (a JS object), put into the CSS by script (see the placeholders below), or are
    plain values or a local calc.
  - A value only known at run time is set as the real CSS property inline (`style.gridColumn = '3 / span 2'`), never as
    a custom property that the stylesheet reads back.
  - A package for any stack ships only its default theme. A theme on a UI library's own custom properties (e.g.
    `var(--mantine-…)`) belongs to the package built for that library, never to the component's package. Never new
    custom properties of our own.
  - Apps may have a handful of their own, each only with explicit permission (ask first, with the name and why nothing
    else does), always with the app's prefix (`--user-manager-accent-color`), never a generic name like `--shadow`:
    they inherit into everything inside and collide with other libraries.
- Ready themes (the default look, one for a UI library) are functions, never exported constants:
  `create<Variant><Package>Theme(theme?: <Package>Theme): <Package>Theme`, the default variant plain
  `create<Package>Theme`. Its one argument, of the package's theme type, is put on top of the variant's values (an
  `undefined` key hides nothing); a new object each call. So a host starts from a ready theme and changes a part of it
  in one call: `createMantineCalendarTheme({ buttonBorderRadius: '4px' })`. The package keeps its defaults as
  internal constants.
- Theme tokens (the keys of a package's theme): `<area><state><cssProperty>` in camelCase, the full name of the CSS
  property they set last; no area for the whole component: `textColor`, `borderRadius`, `fontSize`,
  `buttonHoverBackgroundColor`, `dialogBorderRadius`, `toastTitleColor`, `sidebarWidth`.
  - A part that is only a line, a ring, a bar or a mark ends in `Color` (`dividerColor`, `focusRingColor`,
    `progressColor`, `badgeIconColor`).
  - A choice between layouts may be an enum of its own instead of CSS values, named after what it chooses
    (`selectionMarkPosition: 'start' | 'end' | 'none'`); script turns it into CSS (`order`, `display`).
  - An icon whose color the theme sets is a CSS image (`url(…)` of an SVG, or a UI library's variable), drawn as a
    `mask` filled with its color (`…Icon` and `…Color`); a two-color one gets a second layer
    (`…SecondaryIcon`, `…SecondaryColor`).
  - The same pattern in every package, so a theme reads alike everywhere.
- Placeholders in a stylesheet source: `var(--param-…)`, e.g. `var(--param-text-color)`.
  - Script replaces each by a value (e.g. the theme's) before the browser sees the CSS: no custom property at run time.
  - Valid CSS for the tooling (editors, formatters, linters), unlike Less or Sass variables.
  - No package name in it.
- CSS without shadow DOM and without CSS modules: BEM.
  - The block is the package's name (`data-table`), its elements `data-table__cell-text` (kebab case), state as `data-*`
    attributes (`data-selected`), no modifiers.
  - Except the design language (`ui-*`, only in demos): a variant of a block is a modifier (`ui-button--primary`).
  - Every selector is scoped to a block of its own (e.g. `.demo-fields .mantine-TextInput-error`), never bare classes
    of a library like Mantine's (they reach every app on the page).
  - Keyframes and container names carry the prefix too (`data-table-spin`).
- Native CSS nesting, no preprocessors. Keep it shallow (two or three levels); write full BEM names (no `&__element`).
- No inline styles where a stylesheet can do it, no `!important`, never remove focus outlines.
- State as attributes (`data-*`, `inert`, `hidden`), not as conditional inline styles.
- No overscroll: every scroll area has `overscroll-behavior: none` (sideways-only ones `overscroll-behavior-x: none`):
  no bounce at the ends, and the page does not scroll on.
