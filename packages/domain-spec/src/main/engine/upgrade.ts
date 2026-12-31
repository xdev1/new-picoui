import type { AnyEntity, DomainChange, DomainChanges, InstalledDomain, Model, UpgradeStep } from '../api/index.js';
import { DOMAIN_FORMAT } from '../wire/domain-json.js';
import { storedFieldsOf } from './rows.js';

export { changesOf, drop, rename };

type InstalledField = Readonly<Record<string, unknown>>;
type InstalledFields = Readonly<Record<string, InstalledField>>;

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// "meeting" or "meeting.topic".
function named(name: string): { readonly entity: string; readonly field?: string } {
  const [entity = '', field, ...more] = name.split('.');

  if (entity === '' || field === '' || more.length > 0) {
    throw new Error(`A step names an entity ("meeting") or one of its fields ("meeting.topic"), not "${name}".`);
  }

  return field === undefined ? { entity } : { entity, field };
}

/**
 * An upgrade's step: an entity or a field of the installed domain has another name now. A field's
 * entity by its name of now; `to` is the new name alone.
 *
 * ```ts
 * rename('meeting.topic', 'title');
 * rename('meeting', 'session');
 * ```
 *
 * It does nothing where the old name is not installed, or is still in the domain: it may stay.
 */
function rename(name: string, to: string): UpgradeStep {
  if (to === '' || to.includes('.')) {
    throw new Error(`The new name is a name alone, not "${to}".`);
  }

  return { kind: 'rename', ...named(name), to };
}

/**
 * An upgrade's step: an entity or a field of the installed domain goes, with what is kept of it.
 * It does nothing where the name is not installed, or is still in the domain: it may stay.
 *
 * ```ts
 * drop('meeting.room');
 * ```
 */
function drop(name: string): UpgradeStep {
  return { kind: 'drop', ...named(name) };
}

// The stored fields of an installed entity, by their names.
function installedFields(entity: unknown): InstalledFields {
  const fields = isObject(entity) && isObject(entity['fields']) ? entity['fields'] : {};

  return Object.fromEntries(
    Object.entries(fields).filter((each): each is [string, InstalledField] =>
      isObject(each[1]) && !each[1]['computed']
    ),
  );
}

// What a field's values are kept as, in words: fields of the same form keep their values.
function storedFormOf(field: InstalledField): string {
  const { kind, zone, multiple } = field;
  const one = kind === 'dateTime'
    ? zone ? 'date and time with its zone' : 'date and time'
    : ['number', 'boolean', 'date', 'time', 'instant', 'group', 'file', 'list', 'oneOf'].includes(String(kind))
    ? String(kind)
    : 'text';

  return multiple ? `list of ${one}s` : one;
}

// The fields within a group, a file, a list's parts or a state's, by their names: one of a name is the
// same in every state.
function partsOf(field: InstalledField): InstalledFields {
  const within = isObject(field['states']) ? Object.values(field['states']) : [field['fields']];

  return Object.assign({}, ...within.map((fields) => installedFields({ fields })));
}

/**
 * What changes for a backend from the installed domain to the model as it is, for its upgrade.
 * Without an installed domain everything is new.
 *
 * - Worked out: a new entity, a new stored field.
 * - By a step: an installed entity or stored field that the model no longer has (`rename()`,
 *   `drop()`); without its step it is refused.
 * - Always refused: a field whose values are kept in another form (a text that is a number now),
 *   also one within a group, a list or a state; an installed domain of another `format`.
 */
function changesOf(installed: InstalledDomain, model: Model, steps: readonly UpgradeStep[] = []): DomainChanges {
  if (installed !== undefined && installed.format !== DOMAIN_FORMAT) {
    const format = (installed.format as unknown) === undefined ? 'no format' : `the format ${installed.format}`;

    return { changes: [], refused: [`The installed domain has ${format}; this version reads ${DOMAIN_FORMAT}.`] };
  }

  const before = isObject(installed?.entities) ? installed.entities : {};
  const now = model.entities as Readonly<Record<string, AnyEntity>>;
  const changes: DomainChange[] = [];
  const refused: string[] = [];
  const stepFor = (entity: string, field?: string) =>
    steps.find((each) => each.entity === entity && each.field === field);

  // The installed entities by their names of now.
  const entities = new Map<string, unknown>();

  for (const [name, entity] of Object.entries(before)) {
    const step = Object.hasOwn(now, name) ? undefined : stepFor(name);

    if (Object.hasOwn(now, name)) {
      entities.set(name, entity);
    } else if (step?.kind === 'drop') {
      changes.push({ kind: 'dropEntity', entity: name });
    } else if (step === undefined) {
      refused.push(
        `The entity "${name}" is installed and no longer in the domain: rename("${name}", …) or drop("${name}").`,
      );
    } else if (!Object.hasOwn(now, step.to) || Object.hasOwn(before, step.to)) {
      refused.push(`rename("${name}", "${step.to}"): "${step.to}" is no new entity of the domain.`);
    } else {
      changes.push({ kind: 'renameEntity', from: name, to: step.to });
      entities.set(step.to, entity);
    }
  }

  const fieldChanges: DomainChange[] = [];
  const added: DomainChange[] = [];

  for (const [entity, definition] of Object.entries(now)) {
    const fields = storedFieldsOf(definition) as InstalledFields;

    if (!entities.has(entity)) {
      added.push({ kind: 'addEntity', entity });
      continue;
    }

    const old = installedFields(entities.get(entity));
    const renamed = new Set<string>();

    const same = (path: string, was: InstalledField, is: InstalledField) => {
      if (storedFormOf(was) !== storedFormOf(is)) {
        refused.push(
          `"${entity}.${path}" was a ${storedFormOf(was)} and is a ${storedFormOf(is)} now: its values cannot be kept.`,
        );

        return;
      }

      const parts = partsOf(is);

      for (const [name, part] of Object.entries(partsOf(was))) {
        if (Object.hasOwn(parts, name)) {
          same(`${path}.${name}`, part, parts[name] as InstalledField);
        }
      }
    };

    const kept = (to: string, was: InstalledField) => {
      const is = fields[to];

      if (is !== undefined) {
        same(to, was, is);
      }
    };

    for (const [name, was] of Object.entries(old)) {
      const step = Object.hasOwn(fields, name) ? undefined : stepFor(entity, name);

      if (Object.hasOwn(fields, name)) {
        kept(name, was);
      } else if (step?.kind === 'drop') {
        fieldChanges.push({ kind: 'dropField', entity, field: name, installed: was });
      } else if (step === undefined) {
        refused.push(
          `"${entity}.${name}" is installed and no longer in the domain: `
            + `rename("${entity}.${name}", …) or drop("${entity}.${name}").`,
        );
      } else if (!Object.hasOwn(fields, step.to) || Object.hasOwn(old, step.to) || renamed.has(step.to)) {
        refused.push(`rename("${entity}.${name}", "${step.to}"): "${step.to}" is no new field of "${entity}".`);
      } else {
        renamed.add(step.to);
        kept(step.to, was);
        fieldChanges.push({ kind: 'renameField', entity, from: name, to: step.to, installed: was });
      }
    }

    added.push(
      ...Object.keys(fields)
        .filter((name) => !Object.hasOwn(old, name) && !renamed.has(name))
        .map((field) => ({ kind: 'addField' as const, entity, field })),
    );
  }

  return { changes: [...changes, ...fieldChanges, ...added], refused };
}
