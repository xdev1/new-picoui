import { describe, expect, it } from 'vitest';

import { humanize } from '../../../../main/components/data-table/core/headers.js';

describe('humanize', () => {
  it('makes a key readable', () => {
    expect(humanize('firstName')).toBe('First name');
    expect(humanize('zip_code')).toBe('Zip code');
    expect(humanize('created-at')).toBe('Created at');
    expect(humanize('email')).toBe('Email');
  });
});
