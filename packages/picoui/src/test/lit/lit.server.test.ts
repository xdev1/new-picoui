import { expect, it } from 'vitest';

// Plain Node, no DOM (the project `server`): a Lit app rendered on a server imports the entry too.
it('the entry for Lit loads without a DOM', async () => {
  const entry = await import('../../main/lit/index.js');

  expect(typeof HTMLElement).toBe('undefined');
  expect(typeof entry.bind).toBe('function');
});
