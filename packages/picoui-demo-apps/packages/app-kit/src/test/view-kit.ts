import { vi } from 'vitest';

import { createDataCache } from '../main/data/data-cache.js';
import { prepareForm } from '../main/form/open-form.js';
import { inMemoryProvider, seed } from '../main/index.js';
import type { HashRouter } from '../main/router/hash-router.js';
import { relationsTo } from '../main/shared/model.js';
import type { ViewKit, ViewModule } from '../main/shared/view-kit.js';
import { createTexts } from '../main/texts/texts.js';
import { domain, organization, person } from './model.js';

export { plainPage, viewKitOf };

/** A module's record page of which nothing is said. */
const plainPage: ViewModule<string>['page'] = { subtitle: [], actions: [] };

/** The views' kit without a framework: its content is a text; modules for organizations and people only. */
function viewKitOf(router: HashRouter, parts: Partial<ViewKit<string>> = {}): ViewKit<string> {
  const texts = createTexts(undefined, {});

  return {
    data: inMemoryProvider(domain, {
      seed: [
        seed(organization, [{ id: 'o1', name: 'Acme' }]),
        seed(person, [{ id: 'p1', name: 'Ada', email: 'ada@example.com', organization: 'o1' }]),
      ],
    }),
    cache: createDataCache(domain),
    texts,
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
      editForm: (entity, record, layout) =>
        prepareForm(entity, { initial: record, ...(layout ? { layout } : {}) }, texts),
      askDiscard: vi.fn(async () => true),
    },
    savedFilters: undefined,
    moduleOf: (
      entity,
    ) => (entity === organization || entity === person ? { key: entity.name, list: {}, page: plainPage } : undefined),
    relationsTo: (entity) => relationsTo(domain, entity),
    show: (content) => (typeof content === 'string' ? content : content.map((part) => part.href ?? part.text).join('')),
    showFields: (fields) => fields.map(({ label, value }) => `${label}: ${value}`).join('; '),
    urlOf: (file) => `/files/${file.id}`,
    showForm: (form) => `form: ${form.core.leaves.map(({ path }) => path).join(', ')}`,
    showRecord: (component, record) => (component as (record: object) => string)(record),
    ...parts,
  };
}
