export type { LayoutAlign, LayoutGap };

/**
 * Where a layout element puts its children across its direction: their start, center, end,
 * stretched, on a baseline.
 */
type LayoutAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';

/**
 * The space between the children of a layout element (`<ui-stack>`, `<ui-cluster>`, `<ui-flank>`,
 * `<ui-grid>`), in the size of the text around it: `none`, `extra-small` (0.25em), `small` (0.5em),
 * `medium` (1em, the default) or `large` (2em).
 */
type LayoutGap = 'none' | 'extra-small' | 'small' | 'medium' | 'large';
