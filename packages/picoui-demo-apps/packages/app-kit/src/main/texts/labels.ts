import type { FieldOption } from 'picoui';

import type { AnyAction, AnyEntity, AnyFieldSpec, BaseRecord } from '../api/index.js';
import type { KitTexts } from './texts.js';

export { actionLabel, addLabel, choiceLabel, choiceOptions, LONG_CHOICE, recordTitle };

type Values = Readonly<Record<string, unknown>>;

/** A record's title: its title field's value, a link's both sides, else its id. */
const recordTitle = (entity: AnyEntity, record: Values): string => {
  if (entity.link !== undefined) {
    const refs = (record as Partial<BaseRecord>).refs ?? {};

    return entity.link.flatMap((side) => refs[side]?.map((ref) => ref.title) ?? []).join(' – ');
  }

  return String(record[entity.title] ?? record['id'] ?? '');
};

/** An action's label: the app's text of `<entity><Action>`, else its name made readable. */
const actionLabel = (texts: KitTexts, action: AnyAction) => texts.label(action.entity.name, action.name);

/** What adds a record to a list: "New", a link's "Add member" (its other side), a file's "Upload". */
const addLabel = (texts: KitTexts, entity: AnyEntity, fixed: Values = {}) => {
  if (entity.file) {
    return texts.kit('upload');
  }

  const side = entity.link?.find((each) => !(each in fixed));
  const target = side === undefined ? undefined : entity.fields[side]?.target?.();

  return target === undefined ? texts.kit('new') : texts.kit('addRecord', { entity: texts.entity(target) });
};

// More values than a user looks through: they are found by typing.
const LONG_CHOICE = 15;

/** A choice's values as options, in their order; those with labels of their own (a country) by their labels. */
function choiceOptions(
  texts: KitTexts,
  labels: string | undefined,
  path: string,
  spec: AnyFieldSpec,
): readonly FieldOption[] {
  const options = (spec.values ?? []).map((value) => ({
    value,
    label: choiceLabel(texts, labels, path, value, spec),
  }));

  return spec.label === undefined
    ? options
    : options.toSorted((a, b) => a.label.localeCompare(b.label, texts.locale));
}

/**
 * A choice's value as a label: the field's own (`label`), else the app's text of `<entity><Field><Value>`, else the
 * value made readable.
 */
function choiceLabel(
  texts: KitTexts,
  labels: string | undefined,
  path: string,
  value: string,
  spec: AnyFieldSpec,
): string {
  if (spec.label !== undefined) {
    return spec.label(value, texts.locale);
  }

  return labels === undefined ? texts.label(path, value) : texts.label(labels, path, value);
}
