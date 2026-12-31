import { defineDomain } from 'domain-spec';

import { approveMinutes, cancel, markHeld } from './actions.js';
import { choices } from './choices.js';
import { filters } from './filters.js';
import { computedFields } from './formulas.js';
import { model } from './model.js';
import { searches } from './search.js';

export { domain };

const domain = defineDomain({
  model,
  timeZone: 'Europe/Berlin',
  formulas: computedFields,
  search: searches,
  filters,
  choices,
  actions: [cancel, markHeld, approveMinutes],
});
