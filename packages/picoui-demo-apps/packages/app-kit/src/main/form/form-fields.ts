import type { FieldOption, TextFieldElement } from 'picoui';

import type { AnyEntity, AnyFieldSpec, DataProvider, WhereOf } from '../api/index.js';
import { isList, textKey } from '../shared/utils.js';
import type { FormItemOf, FormLayoutOf } from '../shared/views.js';
import { pathOfView } from '../shared/views.js';
import { choiceOptions, LONG_CHOICE, recordTitle } from '../texts/labels.js';
import type { KitTexts } from '../texts/texts.js';
import type { FormBinding, FormModel } from './form.js';
import { nested } from './form.js';
import type { FormLeaf } from './leaves.js';

export type { FieldKind, FieldSettings, FormField };
export { formFieldsOf, selectNameOnFocus };

/** Which of picoui's fields shows a field of a form: a stack has a component for each. */
type FieldKind =
  | 'text'
  /** A file's name: a text field with `selectNameOnFocus()`. */
  | 'fileName'
  | 'longText'
  | 'email'
  | 'password'
  | 'number'
  | 'boolean'
  /** A select field. */
  | 'choice'
  /** Of many values: a combo field. */
  | 'longChoice'
  | 'date'
  /** An autocomplete field. */
  | 'relation';

/** The properties of picoui's field besides its binding, named as in every stack. */
type FieldSettings = {
  readonly disabled: boolean;
  readonly description?: string;
  readonly rows?: number;
  readonly step?: number;
  readonly multiple?: true;
  readonly options?: readonly FieldOption[];
  readonly selectionMode?: 'date' | 'dateTime' | 'time';
  readonly load?: (query: string, signal: AbortSignal) => Promise<readonly FieldOption[]>;
  readonly minQueryLength?: number;
  readonly selectedOptions?: readonly FieldOption[];
};

/** What a form shows, in its order. `C` is what the stack renders. */
type FormField<C> =
  | {
    readonly kind: 'field';
    readonly key: string;
    readonly field: FieldKind;
    readonly bind: FormBinding;
    readonly settings: FieldSettings;
  }
  /** Several side by side. */
  | { readonly kind: 'row'; readonly key: string; readonly fields: readonly FormField<C>[] }
  /** A group's fields under its heading. */
  | { readonly kind: 'group'; readonly key: string; readonly heading: string; readonly fields: readonly FormField<C>[] }
  /** The app's own field. */
  | { readonly kind: 'own'; readonly key: string; readonly content: C };

type Context = { readonly form: FormModel; readonly texts: KitTexts; readonly data: DataProvider | undefined };

/** A form's fields as picoui's, each by its type, in the order of the layout; without one, every field of the form. */
function formFieldsOf<C>(
  form: FormModel,
  layout: FormLayoutOf<C> | undefined,
  texts: KitTexts,
  data: DataProvider | undefined,
): readonly FormField<C>[] {
  const context = { form, texts, data };
  const items = layout ?? [...new Set(form.core.leaves.map((leaf) => leaf.group?.key ?? leaf.path))];

  return items.flatMap((item): readonly FormField<C>[] =>
    isList(item)
      ? [{
        kind: 'row',
        key: item.map(pathOfView).join(),
        fields: item.flatMap((each: FormItemOf<C>) => itemOf(context, each)),
      }]
      : itemOf(context, item)
  );
}

// A field, the app's own in its place, or a group's fields.
function itemOf<C>(context: Context, item: FormItemOf<C>): readonly FormField<C>[] {
  const { form, texts } = context;
  const name = pathOfView(item);

  if (typeof item !== 'string') {
    const bind = nested(form.state().bindings)[name];

    return bind === undefined ? [] : [{ kind: 'own', key: name, content: item.render(bind) }];
  }

  const leaves = form.core.leaves.filter((leaf) => leaf.path === name || leaf.group?.key === name);
  const fields = leaves.flatMap((leaf) => fieldOf<C>(context, leaf));

  return leaves[0]?.group?.key === name
    ? [{
      kind: 'group',
      key: name,
      heading: form.labels === undefined ? texts.label(name) : texts.label(form.labels, name),
      fields,
    }]
    : fields;
}

// A field by its type; a read-only one is disabled.
function fieldOf<C>(context: Context, { path, spec }: FormLeaf): readonly FormField<C>[] {
  const { form, texts } = context;
  const bind = form.state().bindings[path];
  const chosen = choose(context, path, spec);

  if (bind === undefined || chosen === undefined) {
    return [];
  }

  const [field, settings] = chosen;
  const help = texts.app(textKey(form.labels ?? '', path, 'help'));

  return [{
    kind: 'field',
    key: path,
    field,
    bind,
    settings: { disabled: spec.readOnly, ...(help === null ? {} : { description: help }), ...settings },
  }];
}

type Choice = readonly [field: FieldKind, settings?: Partial<FieldSettings>];

function choose(context: Context, path: string, spec: AnyFieldSpec): Choice | undefined {
  const { form, texts } = context;
  const { entity } = form;

  switch (spec.kind) {
    case 'longText':
      return ['longText', spec.rows === undefined ? {} : { rows: spec.rows }];

    case 'email':
    case 'password':
    case 'boolean':
      return [spec.kind];

    case 'number':
      return ['number', spec.step === undefined ? {} : { step: spec.step }];

    case 'choice': {
      const options = choiceOptions(texts, form.labels, path, spec);

      return spec.multiple
        ? ['choice', { options, multiple: true }]
        : [options.length > LONG_CHOICE ? 'longChoice' : 'choice', { options }];
    }

    case 'date':
    case 'dateTime':
    case 'time':
      return ['date', { selectionMode: spec.kind }];

    case 'belongsTo':
      return relationOf(context, path, spec);

    case 'files':
    case 'list':
      // picoui's file upload and list field come in a later step.
      return undefined;

    default:
      return [entity?.file === true && path === entity.title ? 'fileName' : 'text'];
  }
}

// The records of the other entity: those the search finds, limited by `among`.
function relationOf({ form, data }: Context, path: string, spec: AnyFieldSpec): Choice {
  const target = spec.target?.();

  if (target === undefined || data === undefined) {
    return ['text', { disabled: true }];
  }

  const among = form.entity?.among[path];

  return ['relation', {
    minQueryLength: 0,
    selectedOptions: (form.refs[path] ?? []).map((ref) => ({ value: ref.id, label: ref.title })),
    load: async (search, signal) => {
      const where = among === undefined
        ? {}
        : await among({ ...form.initial, ...form.core.typed() }, {
          get: (entity, id) => data.get(entity, id, signal),
        });
      const page = { offset: 0, limit: 20 };
      const found = await data.find(target, { where: where as WhereOf<AnyEntity>, search, page }, signal);

      return found.records.map((record) => ({ value: record.id, label: recordTitle(target, record) }));
    },
    ...(spec.multiple ? { multiple: true } : {}),
  }];
}

/**
 * A file's name: the first focus selects it without its extension, so typing keeps the type. Returns the function that
 * ends it.
 */
function selectNameOnFocus(input: TextFieldElement): () => void {
  const select = () => {
    const dot = input.value.lastIndexOf('.');

    input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
  };

  input.addEventListener('focus', select, { once: true });

  return () => input.removeEventListener('focus', select);
}
