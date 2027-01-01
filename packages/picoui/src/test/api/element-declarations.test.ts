import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { DECLARATIONS, declaredElements } from '../../../scripts/elements.js';
import { declarationOf } from '../../main/components/shared/component.js';
import * as entry from '../../main/index.js';
import '../../main/ui/index.js';

type ElementClass = abstract new() => object;

const declared = declaredElements(
  Object.fromEntries(
    globSync(DECLARATIONS).sort().map((file) => [file, readFileSync(file, 'utf8')]),
  ),
);

// The classes of the main entry that are built on the component library, by their names.
const classes = new Map(
  Object.entries(entry).flatMap(([name, value]): [string, ElementClass][] =>
    typeof value === 'function' && declarationOf(value as ElementClass) !== undefined
      ? [[name, value as ElementClass]]
      : []
  ),
);

// A default as a declaration's `@default` writes it.
function defaultText(value: unknown): string {
  return typeof value === 'string' ? `'${value}'` : typeof value === 'number' ? String(value) : JSON.stringify(value);
}

// The public members a class adds to the component library's bases: its own and its base classes' down to them, without
// the callbacks the browser calls.
function ownMembers(type: ElementClass): string[] {
  const names = new Set<string>();

  for (let each: ElementClass = type; declarationOf(each) !== undefined; each = Object.getPrototypeOf(each)) {
    for (const name of Object.getOwnPropertyNames(each.prototype)) {
      names.add(name);
    }
  }

  names.delete('constructor');

  return [...names].filter((name) => !name.endsWith('Callback'));
}

describe('the elements\' declarations (src/main/api/elements)', () => {
  it('declare every element of the main entry that is built on the component library', () => {
    expect(declared.map(({ className }) => className).sort()).toEqual([...classes.keys()].sort());
  });

  describe.each(declared)('$className', ({ tag, className, declaration }) => {
    const type = classes.get(className)!;
    const real = declarationOf(type)!;

    it('names the tag the entry `picoui/all` registers its class under', () => {
      expect(Object.getPrototypeOf(customElements.get(tag))).toBe(type);
    });

    it('says whether the class is form-associated', () => {
      expect(declaration.formAssociated).toBe(real.formAssociated);
    });

    it('gives each prop of the class its default, its attribute and whether it is reflected', () => {
      const props = new Map(declaration.props.map((prop) => [prop.name, prop]));

      expect(
        real.props.map(({ name }) => ({
          name,
          default: props.get(name)?.default,
          attribute: props.get(name)?.attribute,
          reflected: props.get(name)?.reflected,
        })),
      ).toEqual(
        real.props.map((prop) => ({
          name: prop.name,
          default: defaultText(prop.default),
          attribute: prop.attribute,
          reflected: prop.reflected,
        })),
      );
    });

    it('declares every public member of the class', () => {
      const names = new Set([
        ...[...declaration.props, ...declaration.methods].map(({ name }) => name),
        ...declaration.inherited,
      ]);

      expect(ownMembers(type).filter((name) => !names.has(name))).toEqual([]);
    });

    it('names no part after the element: the part of its main box is `base`', () => {
      expect(declaration.parts.map(({ name }) => name)).not.toContain(tag.slice('ui-'.length));
    });

    it('describes the element and each of its members, slots, parts and events', () => {
      const { props, methods, slots, parts, events } = declaration;
      const described = [...props, ...methods, ...slots, ...parts, ...events];

      expect(declaration.description).not.toBe('');
      expect(described.filter(({ description }) => description === '').map(({ name }) => name)).toEqual([]);
    });
  });
});
