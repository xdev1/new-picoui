import type { AnyEntity, EntityMap, FieldData, Fields, Model } from '../api/index.js';
import { entity } from '../dsl/entity.js';
import { choice, file, number, text } from '../dsl/fields.js';
import { id } from '../dsl/value-types.js';
import { fieldsOf } from '../reading/fields.js';

export type { UploadState };
export { storedModelOf, systemModel, UPLOAD, uploadStates };

const UPLOAD = '_upload';

/** `staged`: no record has it yet; `kept`: one has it; `dropped`: its content is to go. */
const uploadStates = ['staged', 'kept', 'dropped'] as const;

type UploadState = typeof uploadStates[number];

// As a file's own field of this name, but stored.
const uploadedAt: FieldData = { ...fieldsOf(file() as FieldData)?.['uploadedAt'] as FieldData, computed: false };

// An app's entity cannot have such a name: `id()` refuses it.
const own = (name: string, fields: object): AnyEntity =>
  Object.freeze({ ...entity(id('system'), { fields: fields as Fields }), id: { ...id('system'), name }, name });

/** The entities the engine keeps for itself, beside the app's. */
const systemModel: Model = Object.freeze({
  kind: 'model',
  entities: Object.freeze({
    // An uploaded file; the row's id is the file's.
    [UPLOAD]: own(UPLOAD, {
      name: text(),
      type: text(),
      size: number(),
      uploadedAt,
      uploadedBy: text(),
      state: choice(uploadStates, { required: true }),
    }),
  }),
});

/** What a store keeps the rows of: the model's entities, and the engine's own. */
function storedModelOf(model: Model): Model {
  return Object.freeze({
    kind: 'model',
    entities: Object.freeze({ ...model.entities, ...systemModel.entities }) as EntityMap,
  });
}
