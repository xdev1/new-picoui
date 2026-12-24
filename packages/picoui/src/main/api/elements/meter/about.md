# The meter

- `MeterElement` (`<ui-meter>`): a bar that shows how much of something is used or reached: a budget, the disk space, a
  target. Only a display. Rendered with `shared/vdom/` (JSX).
- `value` (`0` by default) and `max` (`100`), attributes, reflected: finite numbers, `value` at least 0, `max` above 0;
  an invalid attribute is the default, an invalid property throws a `RangeError`. A value above `max` is allowed and
  fills the bar, nothing more: that it is too much says the app, by `valueText` and `tone`.
- Two optional texts in one line above the bar: `label` at its start (cut with an ellipsis), `valueText`
  (`value-text`) at its end. Without either only the bar. The element makes no text of the value itself: only the app
  knows its unit and its words.
- `tone` (`MeterTone`, the badge's tones, `info` by default: the accent; reflected). No thresholds at which it
  changes by itself: a high value is good for a target and bad for a budget.
- `color` (any CSS color, `''`: none; reflected): the bar's color in place of the tone's, for a category (a project). An
  invalid attribute is none, an invalid property throws a `RangeError`. Set inline: only known at run time.
- As wide as its container, the bar `0.5em` high: no `size` until a page needs one.
- For assistive tech the role `meter` (of its internals), named by `label` (else the host's `aria-label`), from 0 to
  `max` (a value above it as `max`: ARIA allows no more), read as `valueText`, else as the percentage in the adapter's
  locale (also above 100%). No texts of its own.
- The look from the package's theme, no keys of its own: the track a tint of `mutedTextColor`, the label in `fontSize`,
  the value muted in `smallFontSize`; `success` and `warning` are the badge's fixed colors. In forced colors the bar has
  a line around it and the system's highlight color. Parts: `label`, `value`, `track`, `fill`.
- Not in it: the progress of a task (another role, with an unknown state), several parts in one bar, a mark for a target,
  until a page needs them.
- React: `Meter` (its props as properties, `ref`); on the server nothing. Vue: `Meter`.
- Tests: `src/test/components/meter/` (`meter.test.ts`; `meter.browser.test.ts`: the bar's width and colors),
  `src/test/react/meter.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page "Meter" in "Data"
  (`src/explorer/components/meter/meter.md`, see "Pages written in Markdown").
