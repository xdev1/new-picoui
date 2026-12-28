import { vi } from 'vitest';

import { createDataCache } from '../main/data/data-cache.js';
import { inMemoryProvider, seed } from '../main/index.js';
import type { HashRouter } from '../main/router/hash-router.js';
import { relationsTo } from '../main/shared/model.js';
import type { ViewKit } from '../main/shared/view-kit.js';
import { createTexts } from '../main/texts/texts.js';
import { domain, organization, person } from './model.js';

export { viewKitOf };

/** The views' kit without a framework: its content is a text; modules for organizations and people only. */
function viewKitOf(router: HashRouter, parts: Partial<ViewKit<string>> = {}): ViewKit<string> {
  return {
    data: inMemoryProvider(domain, {
      seed: [
        seed(organization, [{ id: 'o1', name: 'Acme' }]),
        seed(person, [{ id: 'p1', name: 'Ada', email: 'ada@example.com', organization: 'o1' }]),
      ],
    }),
    cache: createDataCache(domain),
    texts: createTexts(undefined, {}),
    router,
    flows: {
      create: vi.fn(async () => ({ id: 'new', version: '1', can: {}, refs: {} })),
      upload: vi.fn(async () => true),
      edit: vi.fn(async () => true),
      remove: vi.fn(async () => true),
      download: vi.fn(async () => {}),
      run: vi.fn(async () => true),
      move: vi.fn(async () => {}),
      manage: vi.fn(async () => {}),
    },
    savedFilters: undefined,
    moduleOf: (entity) => (entity === organization || entity === person ? { key: entity.name, list: {} } : undefined),
    relationsTo: (entity) => relationsTo(domain, entity),
    show: (content) => (typeof content === 'string' ? content : content.map((part) => part.href ?? part.text).join('')),
    showFields: (fields) => fields.map(({ label, value }) => `${label}: ${value}`).join('; '),
    showRecord: (component, record) => (component as (record: object) => string)(record),
    ...parts,
  };
}
