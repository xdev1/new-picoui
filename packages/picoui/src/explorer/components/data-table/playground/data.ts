import type { PlaygroundFlag, PlaygroundSetting } from '../../../playground/controls.js';

export { flags, settings };

// The table's settings with a set of values, each a select of the playground: the attribute, its values and the one
// the playground starts with.
const settings: readonly PlaygroundSetting[] = [
  { name: 'density', values: ['compact', 'normal', 'comfortable'], start: 'compact' },
  { name: 'layout', values: ['auto', 'table', 'cards'], start: 'auto' },
  { name: 'selection-appearance', values: ['neutral', 'accent'], start: 'accent' },
  { name: 'row-action-look', values: ['icon', 'label', 'iconAndLabel'], start: 'icon' },
  { name: 'pager-position', values: ['footer', 'toolbar'], start: 'footer' },
  { name: 'footer', values: ['auto', 'always', 'never'], start: 'auto' },
  { name: 'filter-placement', values: ['auto', 'drawer', 'dialog', 'table'], start: 'auto' },
];

// The table's boolean attributes, and the height the page gives it.
const flags: readonly PlaygroundFlag[] = [
  { name: 'striped' },
  { name: 'searchable', on: true },
  { name: 'reloadable', on: true },
  { name: 'show-total', on: true },
  { name: 'limited-height', label: 'Limited height', on: true },
];
