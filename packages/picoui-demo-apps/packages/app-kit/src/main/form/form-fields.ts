import type { FieldOption, FileItem, TextFieldElement, UploadFunction } from 'picoui';

import type { AnyEntity, AnyFieldSpec, DataProvider, WhereOf } from '../api/index.js';
import { isList, textKey } from '../shared/utils.js';
import type { BlocksOf, FormItemOf, FormLayoutOf, RowsOf, SectionOf } from '../shared/views.js';
import { isBeside, isSection, pathOfView, runsOf } from '../shared/views.js';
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

/** A file the record has already: its name, where it is to be had, and its removal. */
type KeptFile = {
  readonly id: string;
  readonly name: string;
  readonly href: string | undefined;
  /** What its button does, as a text. */
  readonly removeLabel: string;
  readonly remove: () => void;
};

/** The properties of picoui's file upload. */
type UploadSettings = {
  readonly name: string;
  readonly multiple: boolean;
  readonly maxFiles: number;
  readonly error: string;
  readonly disabled: boolean;
  readonly upload: UploadFunction;
};

/** An item of a list: a form of its own. */
type FormItem = {
  readonly key: string;
  readonly form: FormModel;
  readonly removeLabel: string;
  readonly remove: () => void;
};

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

type FormTab<C> = { readonly key: string; readonly label: string; readonly fields: readonly FormField<C>[] };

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
  /** A section's or a group's fields under its heading. */
  | { readonly kind: 'group'; readonly key: string; readonly heading: string; readonly fields: readonly FormField<C>[] }
  /** Sections side by side. */
  | { readonly kind: 'beside'; readonly key: string; readonly sections: readonly FormField<C>[] }
  /** Tabs, each with its fields. */
  | { readonly kind: 'tabs'; readonly key: string; readonly tabs: readonly FormTab<C>[] }
  /** Files: those the record has, and picoui's file upload for more. */
  | {
    readonly kind: 'files';
    readonly key: string;
    readonly label: string;
    readonly required: boolean;
    readonly description: string | undefined;
    readonly kept: readonly KeptFile[];
    readonly settings: UploadSettings;
    /** Another file upload for another one of these: it keeps its files itself. */
    readonly round: number;
    readonly onChange: (items: readonly FileItem[]) => void;
  }
  /** A list's items under its heading, with "Add"; `line`: an item's fields side by side. */
  | {
    readonly kind: 'list';
    readonly key: string;
    readonly heading: string;
    readonly items: readonly FormItem[];
    readonly line: boolean;
    readonly error: string;
    /** The name of "Add": the list's place in the `<form>`, which takes its focus. */
    readonly name: string;
    readonly addLabel: string;
    /** No more items: the list has as many as it may. */
    readonly full: boolean;
    readonly add: () => void;
  }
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
  const entries: FormLayoutOf<C> = layout
    ?? [...new Set(form.core.leaves.map((leaf) => leaf.group?.key ?? leaf.path))];

  return runsOf(entries).flatMap((run, index): readonly FormField<C>[] => {
    if (run.kind === 'blocks') {
      return blocksOf(context, run.blocks);
    }

    const tabs = run.tabs
      .map(({ tab, fields }) => ({ key: tab, label: headingOf(context, tab), fields: blocksOf(context, fields) }))
      .filter(({ fields }) => fields.length > 0);

    return tabs.length === 0 ? [] : [{ kind: 'tabs', key: `tabs:${index}`, tabs }];
  });
}

const blocksOf = <C>(context: Context, blocks: BlocksOf<FormItemOf<C>>): readonly FormField<C>[] =>
  blocks.flatMap((entry): readonly FormField<C>[] => {
    if (isSection(entry)) {
      return sectionOf(context, entry);
    }

    if (isBeside(entry)) {
      const sections = entry.flatMap((section) => sectionOf(context, section));

      return sections.length === 0
        ? []
        : [{ kind: 'beside', key: `beside:${entry.map(({ section }) => section).join()}`, sections }];
    }

    return rowsOf(context, [entry]);
  });

function sectionOf<C>(context: Context, { section, fields: rows }: SectionOf<FormItemOf<C>>): readonly FormField<C>[] {
  const fields = rowsOf(context, rows);

  return fields.length === 0
    ? []
    : [{ kind: 'group', key: `section:${section}`, heading: headingOf(context, section), fields }];
}

const headingOf = ({ form, texts }: Context, key: string): string =>
  form.labels === undefined ? texts.label(key) : texts.label(form.labels, key);

function rowsOf<C>(context: Context, rows: RowsOf<FormItemOf<C>>): readonly FormField<C>[] {
  return rows.flatMap((entry): readonly FormField<C>[] => {
    if (!isList(entry)) {
      return itemOf(context, entry);
    }

    const fields = entry.flatMap((item: FormItemOf<C>) => itemOf(context, item));

    return fields.length === 0 ? [] : [{ kind: 'row', key: entry.map(pathOfView).join(), fields }];
  });
}

// A field, the app's own in its place, or a group's fields; nothing for one that is not asked for.
function itemOf<C>(context: Context, item: FormItemOf<C>): readonly FormField<C>[] {
  const { form } = context;
  const name = pathOfView(item);

  if (!form.core.asked(name)) {
    return [];
  }

  if (typeof item !== 'string') {
    const bind = nested(form.state().bindings)[name];

    return bind === undefined ? [] : [{ kind: 'own', key: name, content: item.render(bind) }];
  }

  const leaves = form.core.leaves.filter((leaf) =>
    (leaf.path === name || leaf.group?.key === name) && form.core.asked(leaf.path)
  );
  const fields = leaves.flatMap((leaf) => fieldOf<C>(context, leaf));

  return leaves[0]?.group?.key === name
    ? [{ kind: 'group', key: name, heading: headingOf(context, name), fields }]
    : fields;
}

// A field by its type; a read-only one is disabled.
function fieldOf<C>(context: Context, { path, spec }: FormLeaf): readonly FormField<C>[] {
  const { form, texts } = context;
  const bind = form.state().bindings[path];
  const help = texts.app(textKey(form.labels ?? '', path, 'help'));

  if (bind !== undefined && spec.kind === 'files') {
    return filesOf(context, path, spec, bind, help ?? undefined);
  }

  if (bind !== undefined && spec.kind === 'list') {
    return listOf(context, path, spec, bind);
  }

  if (bind === undefined) {
    return [];
  }

  const [field, settings] = choose(context, path, spec);

  return [{
    kind: 'field',
    key: path,
    field,
    bind,
    settings: { disabled: spec.readOnly, ...(help === null ? {} : { description: help }), ...settings },
  }];
}

function filesOf<C>(
  { form, texts }: Context,
  path: string,
  spec: AnyFieldSpec,
  bind: FormBinding,
  description: string | undefined,
): readonly FormField<C>[] {
  const files = form.files.get(path);

  if (files === undefined) {
    return [];
  }

  const kept = files.kept();
  const max = spec.maxItems ?? Infinity;

  return [{
    kind: 'files',
    key: path,
    label: bind.label,
    required: bind.required,
    description,
    kept: kept.map((file) => ({
      id: file.id,
      name: file.name,
      href: form.urlOf(file),
      removeLabel: texts.kit('removeItem', { title: file.name }),
      remove: () => files.removeKept(file.id),
    })),
    settings: {
      name: bind.name,
      multiple: max > 1,
      maxFiles: Math.max(max - kept.length, 0),
      error: bind.error,
      disabled: spec.readOnly,
      upload: files.upload,
    },
    round: files.round(),
    onChange: files.change,
  }];
}

// What needs more room than a part of a line.
const roomy = new Set(['longText', 'group', 'files', 'list']);

function listOf<C>(
  { form, texts }: Context,
  path: string,
  spec: AnyFieldSpec,
  bind: FormBinding,
): readonly FormField<C>[] {
  const list = form.lists.get(path);

  if (list === undefined) {
    return [];
  }

  const items = list.items();

  return [{
    kind: 'list',
    key: path,
    heading: bind.label,
    items: items.map(({ key, form }, index) => ({
      key,
      form,
      removeLabel: texts.kit('removeItem', { title: `${bind.label} ${index + 1}` }),
      remove: () => list.remove(key),
    })),
    line: spec.display !== 'stack' && Object.values(spec.fields ?? {}).every((field) => !roomy.has(field.kind)),
    error: bind.error,
    name: bind.name,
    addLabel: texts.kit('add'),
    full: items.length >= (spec.maxItems ?? Infinity),
    add: list.add,
  }];
}

type Choice = readonly [field: FieldKind, settings?: Partial<FieldSettings>];

function choose(context: Context, path: string, spec: AnyFieldSpec): Choice {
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
