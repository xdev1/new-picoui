import { computed, entity, group, longText, number, text, url } from 'domain-spec';

import { OrganizationId } from './ids.js';
import { Country } from './values.js';

export { organization };

const organization = entity(OrganizationId, {
  fields: {
    name: text({ required: true, unique: true }),
    description: longText(),
    address: group({ street: text(), zipCode: text(), city: text(), country: Country() }),
    website: url(),
    people: computed(number({ required: true })),
  },
});
