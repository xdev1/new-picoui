import { expect, it } from 'vitest';

import { addOnCategories, addOnCategoryOf } from '../../explorer/add-on-categories.js';

it('gives a package the category it names, "Other", the last one, for none or an unknown one', () => {
  expect(['visualization', 'files', 'editors', 'visualisation', undefined].map(addOnCategoryOf))
    .toEqual(['visualization', 'files', 'editors', 'other', 'other']);
  expect(addOnCategories.at(-1)!.id).toBe('other');
});
