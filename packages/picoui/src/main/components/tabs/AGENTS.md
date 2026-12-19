# The tabs

- Three elements: `TabsElement` (the owner), `TabElement` and `TabPanelElement`, its direct children, paired by
  their `value` (any order; a panel sets its slot `panel` itself). The tab and the panel have no shadow root: the
  tab is the element itself (`role="tab"`, its content the label), styled by the owner through `::slotted` (one
  theme, the owner's, from the provider), so the ids that link them (`aria-controls`, `aria-labelledby`; made where
  missing) are in one tree.
- `value`: the selected tab's; the attribute's while it names a tab, else the first enabled tab's (the attribute
  stays: a tab added or upgraded later is still found). `orientation` (`TabsOrientation`): `horizontal` (the
  default) a row above the panel with a divider below, `vertical` a column beside it with the divider at its end.
  `tabAlign` (`tab-align`, `TabsAlign`, `null` by default: `start` for a row, `end` for a column, next to the panel):
  a row at its start or end, a column's labels at theirs. `label`: the tablist's accessible name. Invalid attributes
  are the default, invalid properties throw. A tab's `disabled` (`aria-disabled`) and its `selected` (read only).
- The ARIA tabs pattern: one tab stop (the selected tab, else the first enabled one); the arrow keys of the
  orientation (left and right swapped right-to-left) move and choose at once (automatic activation), around the
  ends, past disabled tabs; Home and End. Only on the owner's own tabs: a nested tabs' or a field's keys in a panel
  stay theirs. A click chooses. `change` (bubbling, composed) only for the user's choice.
- Only the selected tab's panel shows (`hidden` on the others, which stay in the DOM: their content keeps its state);
  a panel is in the Tab order (`tabindex="0"`).
- The look, after the design language's `.ui-tabs`: muted labels, the selected one in the text color with a line
  in the accent on the divider's side and a stronger label (a text shadow, not a bolder font: the tab keeps its
  width); a vertical selected tab also on `highlightBackgroundColor`. No new theme keys.
- React: `Tabs` (`value` when given, `orientation`, `tabAlign`, `label`, `onChange(value)`, `ref`), `Tab` (`value`,
  `disabled`, its label as children) and `TabPanel` (`value`, children); each registers its own internal tag.
