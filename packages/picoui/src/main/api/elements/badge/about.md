# The badge

- `BadgeElement` (`<ui-badge>`): a short text in a pill, e.g. a record's status. Its content is the default slot (a
  text, icons).
- `tone` (an attribute, reflected): `neutral` (the default: gray, the theme's active background), `info` (the accent),
  `success`, `warning` (fixed, the design language's status colors), `danger` (the danger color). An invalid attribute
  is the default, an invalid property throws a `RangeError`.
- `appearance` (`BadgeAppearance`, an attribute, reflected): how the tone shows. An invalid attribute is the default,
  an invalid property throws a `RangeError`.
  - `filled` (the default): a pill in the tone's color, the text in the color on it.
  - `tinted`: a pill in a light tint of the tone's color (14% of it), the text in that color; `neutral` like filled.
  - `outlined`: no ground, a line of `1px` and the text in the tone's color (`neutral`: the line `borderColor`, the
    text `textColor`). The line is a border, taken off the padding and the line's height: as large as a filled
    badge.
  - `dot`: no pill: a dot in the tone's color before the text in `textColor` (`neutral`: a muted dot); for a status
    in a table's column.
  - Only the badge element's: the badges of the nav tree and the top bar are filled.
- Only a display: no click, no remove button, no role. The text says what the tone means, not the color alone.
- The pill and the tones are the nav tree's badges' too (`shared/badge-styles.ts`), whose `neutral` is muted text
  without a pill. The choice fields' chips (removable values) are something else.
- The part `base`: the pill. The look from the package's theme, no keys of its own; no texts.
- React: `Badge` (`tone`, `appearance`, `children`, `ref`); on the server nothing.
- Tests: `src/test/components/badge/badge.test.ts`, `src/test/react/badge.test.tsx`. Explorer: the page "Badge" in "Data"
  (`src/explorer/components/badge/badge.md`, see "Pages written in Markdown"), and in the page header's.
