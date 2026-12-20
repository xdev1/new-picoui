import { constant } from '../../../main/components/shared/utils.js';

export type { Flag };
export { flags, flagsOn, settings };

// The table's settings with a set of values, each a select of the playground: the attribute, its values and the one
// the playground starts with.
const settings = constant([
  { attribute: 'density', values: ['compact', 'normal', 'comfortable'], start: 'compact' },
  { attribute: 'layout', values: ['auto', 'table', 'cards'], start: 'auto' },
  { attribute: 'selection-appearance', values: ['neutral', 'accent'], start: 'accent' },
  { attribute: 'row-action-look', values: ['icon', 'label', 'iconAndLabel'], start: 'icon' },
  { attribute: 'pager-position', values: ['footer', 'toolbar'], start: 'footer' },
  { attribute: 'footer', values: ['auto', 'always', 'never'], start: 'auto' },
  { attribute: 'filter-placement', values: ['auto', 'drawer', 'dialog', 'table'], start: 'auto' },
]);

// The table's boolean settings, and the height the page gives it: the options of one checkbox group.
type Flag = 'striped' | 'searchable' | 'reloadable' | 'show-total' | 'limited-height';

const flags = constant<readonly { value: Flag; label: string }[]>([
  { value: 'striped', label: 'striped' },
  { value: 'searchable', label: 'searchable' },
  { value: 'reloadable', label: 'reloadable' },
  { value: 'show-total', label: 'show-total' },
  { value: 'limited-height', label: 'Limited height' },
]);

const flagsOn = constant<readonly Flag[]>(['searchable', 'reloadable', 'show-total', 'limited-height']);
