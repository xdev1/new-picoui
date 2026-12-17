import { describe, expect, it } from 'vitest';

import { crc32 } from '../../../../main/components/shared/archive/crc32.js';

describe('crc32', () => {
  it('gives the check value of CRC-32 and 0 for nothing', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(crc32(new Uint8Array())).toBe(0);
  });
});
