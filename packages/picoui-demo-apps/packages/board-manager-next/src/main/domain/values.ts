import { choice, number, valueType } from 'domain-spec';

import { countries } from './countries.js';

export { Country, ItemDuration, Role };

const Role = valueType('role', choice(['chair', 'viceChair', 'secretary', 'member']));
const Country = valueType('country', choice(countries));
const ItemDuration = valueType('itemDuration', number({ min: 5, max: 240, step: 5, format: 'minutes' }));
