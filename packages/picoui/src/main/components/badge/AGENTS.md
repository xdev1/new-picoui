# The badge

- `BadgeElement` (`<ui-badge>`): a short text in a pill, e.g. a record's status. Its content is the default slot (a
  text, icons).
- `tone` (an attribute, reflected): `neutral` (the default: gray, the theme's active background), `info` (the accent),
  `success`, `warning` (fixed, the design language's status colors), `danger` (the danger color). An invalid attribute
  is the default, an invalid property throws a `RangeError`.
- Only a display: no click, no remove button, no role. The text says what the tone means, not the color alone.
- The pill and the tones are the nav tree's badges' too (`shared/badge-styles.ts`), whose `neutral` is muted text
  without a pill. The choice fields' chips (removable values) are something else.
- The part `badge`. The look from the package's theme, no keys of its own; no texts.
- React: `Badge` (`tone`, `children`, `ref`); on the server nothing.
- Tests: `src/test/components/badge/badge.test.ts`, `src/test/react/badge.test.tsx`. Explorer: the page "Badge" in "Data"
  (`src/explorer/badge/badge.md`, see "Pages written in Markdown"), and in the page header's.
