// The reference of the elements built on the component library (`src/main/components/shared/component.ts`), written
// from what their classes declare (`declarationOf`): their Custom Elements Manifest and a Markdown page with a table
// per element (`npm run elements`), into `.generated/elements/`; and the reference of the React components
// (`react.json`) and of the Vue components (`vue.json`), read from the entries `picoui/react` and `/vue`
// (`reactComponents`, `vueComponents`).
//
// The classes are those the entry `picoui/all` registers: it is loaded in a DOM of jsdom, and every tag it
// defines is noted. A prop's and an event's type is its TypeScript type, read with the
// compiler's API (`elementTypes`).
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { Checker, Project, Type, Symbol as TypeSymbol } from 'typescript/sync';
import {
  API,
  isIndexedAccessType,
  isIntersectionType,
  isUnionType,
  SignatureKind,
  SymbolFlags,
  TypeFlags,
  TypeFormatFlags,
} from 'typescript/sync';

export type {
  ComponentApi,
  ComponentProp,
  ComponentReference,
  ElementDeclaration,
  ElementEntry,
  ElementMembers,
  ElementProp,
  ElementType,
  ElementTypes,
  ManifestClass,
  ManifestPackage,
  NamedEntry,
};
export { elementsManifest, elementsMarkdown, elementTypes, reactComponents, vueComponents };

const SCHEMA_VERSION = '2.1.0';
const ENTRY = 'src/main/ui/index.ts';
const LIBRARY = 'src/main/components/shared/component.ts';
const REACT_ENTRY = 'src/main/react/index.ts';
const VUE_ENTRY = 'src/main/vue/index.ts';
const OUTPUT_FOLDER = '.generated/elements';
// String literals as the project writes them.
const TYPE_FORMAT = TypeFormatFlags.NoTruncation | TypeFormatFlags.UseSingleQuotesForStringLiteralType;

// --- What a class declares: the shape of the component library's `ComponentDeclaration` ---

type NamedEntry = {
  readonly name: string;
  readonly description: string;
};

type ElementProp = {
  readonly name: string;
  readonly type: string;
  readonly nullable: boolean;
  readonly default: unknown;
  readonly attribute?: string;
  readonly reflected: boolean;
  readonly description: string;
};

type ElementDeclaration = {
  readonly description: string;
  readonly formAssociated: boolean;
  readonly props: readonly ElementProp[];
  readonly slots: readonly NamedEntry[];
  readonly parts: readonly NamedEntry[];
  readonly events: readonly NamedEntry[];
};

/** The names of an element's props and events. */
type ElementMembers = {
  readonly props: readonly string[];
  readonly events: readonly string[];
};

/** A TypeScript type as text. */
type ElementType = {
  /** As the code names it: `ButtonVariant`, `readonly MenuEntry[]`. */
  readonly text: string;
  /** What a type alias stands for (`'secondary' | 'primary'`); left out for a type that is no alias. */
  readonly resolved?: string;
};

/** The TypeScript types of an element's props and events, by their names. */
type ElementTypes = {
  readonly props: Readonly<Record<string, ElementType>>;
  readonly events: Readonly<Record<string, ElementType>>;
};

/** An element: its tag, the name of its class, what the class declares, and its members' TypeScript types. */
type ElementEntry = {
  readonly tag: string;
  readonly className: string;
  readonly declaration: ElementDeclaration;
  readonly types: ElementTypes;
};

// --- The manifest (the Custom Elements Manifest's schema, the part written here) ---

type ManifestField = {
  kind: 'field';
  name: string;
  type: ElementType;
  default?: string;
  description?: string;
  attribute?: string;
  reflects?: boolean;
};

type ManifestAttribute = {
  name: string;
  type: ElementType;
  default?: string;
  description?: string;
  fieldName: string;
};

type ManifestNamed = {
  name: string;
  description?: string;
};

type ManifestEvent = ManifestNamed & { type: ElementType };

type ManifestClass = {
  kind: 'class';
  name: string;
  description?: string;
  customElement: true;
  /** Not of the manifest's schema: whether the element takes part in a form. */
  formAssociated?: true;
  tagName: string;
  superclass: { name: string };
  members: ManifestField[];
  attributes: ManifestAttribute[];
  events: ManifestEvent[];
  slots: ManifestNamed[];
  cssParts: ManifestNamed[];
};

type ManifestPackage = {
  schemaVersion: string;
  readme: string;
  modules: {
    kind: 'javascript-module';
    path: string;
    declarations: ManifestClass[];
    exports: {
      kind: 'custom-element-definition';
      name: string;
      declaration: { name: string; module: string };
    }[];
  }[];
};

// A prop's or an event's TypeScript type.
function typeOf(element: ElementEntry, kind: keyof ElementTypes, name: string): ElementType {
  const type = element.types[kind][name];

  if (type === undefined) {
    throw new Error(`<${element.tag}>: no type of ${name} in its ${kind}.`);
  }

  return type;
}

// A type for a table's cell: an alias with what it stands for.
function typeCell({ text, resolved }: ElementType): string {
  return resolved === undefined ? code(text) : `${code(text)}: ${code(resolved)}`;
}

// A default as source text; `undefined` for one that has none (a function).
function defaultText(value: unknown): string | undefined {
  if (typeof value === 'function') {
    return undefined;
  }

  return typeof value === 'string' ? `'${value}'` : JSON.stringify(value);
}

// An entry without the keys that have no value: the manifest leaves them out.
function compact<T extends object>(entry: T): T {
  return Object.fromEntries(Object.entries(entry).filter(([, value]) => value !== undefined)) as T;
}

// A description for the manifest: none when it is empty.
function optional(text: string): string | undefined {
  return text === '' ? undefined : text;
}

function manifestClass(element: ElementEntry): ManifestClass {
  const { tag, className, declaration } = element;

  const named = (entries: readonly NamedEntry[]): ManifestNamed[] =>
    entries.map(({ name, description }) => compact({ name, description: optional(description) }));

  return compact({
    kind: 'class',
    name: className,
    description: optional(declaration.description),
    customElement: true,
    formAssociated: declaration.formAssociated ? true : undefined,
    tagName: tag,
    superclass: { name: 'HTMLElement' },
    members: declaration.props.map((prop): ManifestField =>
      compact({
        kind: 'field',
        name: prop.name,
        type: typeOf(element, 'props', prop.name),
        default: defaultText(prop.default),
        description: optional(prop.description),
        attribute: prop.attribute,
        reflects: prop.reflected ? true : undefined,
      })
    ),
    attributes: declaration.props.flatMap((prop): ManifestAttribute[] =>
      prop.attribute === undefined ? [] : [
        compact({
          name: prop.attribute,
          type: typeOf(element, 'props', prop.name),
          default: defaultText(prop.default),
          description: optional(prop.description),
          fieldName: prop.name,
        }),
      ]
    ),
    events: declaration.events.map(({ name, description }) =>
      compact({ name, description: optional(description), type: typeOf(element, 'events', name) })
    ),
    slots: named(declaration.slots),
    cssParts: named(declaration.parts),
  });
}

/** The Custom Elements Manifest of the elements, all in the module `modulePath` (the entry that registers them). */
function elementsManifest(elements: readonly ElementEntry[], modulePath: string): ManifestPackage {
  return {
    schemaVersion: SCHEMA_VERSION,
    readme: '',
    modules: [
      {
        kind: 'javascript-module',
        path: modulePath,
        declarations: elements.map(manifestClass),
        exports: elements.map(({ tag, className }) => ({
          kind: 'custom-element-definition',
          name: tag,
          declaration: { name: className, module: modulePath },
        })),
      },
    ],
  };
}

// --- The Markdown page ---

// A cell's text: a `|` would end the cell, a line break the row.
function cell(text: string): string {
  return text.replaceAll('|', String.raw`\|`).replaceAll(/\s*\n\s*/g, ' ');
}

function code(text: string | undefined): string {
  return text === undefined ? '' : `\`${cell(text)}\``;
}

function table(heading: string, columns: readonly string[], rows: readonly (readonly string[])[]): string[] {
  if (rows.length === 0) {
    return [];
  }

  return [
    `### ${heading}`,
    '',
    `| ${columns.join(' | ')} |`,
    `| ${columns.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.join(' | ')} |`),
    '',
  ];
}

function namedTable(heading: string, entries: readonly NamedEntry[], defaultName?: string): string[] {
  const rows = entries.map(({ name, description }) => [
    name === '' && defaultName !== undefined ? defaultName : code(name),
    cell(description),
  ]);

  return table(heading, ['Name', 'Description'], rows);
}

/** The elements' reference as Markdown: per element its description and a table each of what it declares. */
function elementsMarkdown(elements: readonly ElementEntry[]): string {
  const lines = elements.flatMap((element) => page(element));

  return `${['# Elements', '', ...lines].join('\n').trimEnd()}\n`;
}

function page(element: ElementEntry): string[] {
  const { tag, declaration } = element;

  return [
    `## \`<${tag}>\``,
    '',
    ...(declaration.description === '' ? [] : [declaration.description, '']),
    ...(declaration.formAssociated ? ['Form-associated.', ''] : []),
    ...table(
      'Properties',
      ['Property', 'Attribute', 'Type', 'Default', 'Description'],
      declaration.props.map((prop) => [
        code(prop.name),
        code(prop.attribute) + (prop.reflected ? ' (reflected)' : ''),
        typeCell(typeOf(element, 'props', prop.name)),
        code(defaultText(prop.default)),
        cell(prop.description),
      ]),
    ),
    ...namedTable('Slots', declaration.slots, '(default)'),
    ...namedTable('Parts', declaration.parts),
    ...table(
      'Events',
      ['Name', 'Type', 'Description'],
      declaration.events.map(({ name, description }) => [
        code(name),
        typeCell(typeOf(element, 'events', name)),
        cell(description),
      ]),
    ),
  ];
}

// --- The TypeScript types ---

/**
 * The TypeScript types of the elements' props and events as text (`readonly MenuEntry[]`, `CustomEvent<Detail>`),
 * per tag: of the type the tag has in `HTMLElementTagNameMap`, in the program of `rootFile` (the entry that declares
 * the tags) with the options of the tsconfig `configFile`. A tag, a prop or an event without a type there throws.
 */
function elementTypes(
  configFile: string,
  rootFile: string,
  members: Readonly<Record<string, ElementMembers>>,
): Record<string, ElementTypes> {
  using api = new API();
  using program = api.createProgram([rootFile], api.parseConfigFile(configFile).options);

  const checker = program.getProject().checker;
  const tagMap = checker.resolveName('HTMLElementTagNameMap', SymbolFlags.Interface);

  if (tagMap === undefined) {
    throw new Error('The program has no HTMLElementTagNameMap.');
  }

  const tags = checker.getDeclaredTypeOfSymbol(tagMap);

  // The types of the named properties of `type`, as text.
  const typesOf = (type: Type, names: readonly string[], what: string): Record<string, ElementType> =>
    Object.fromEntries(names.map((name) => {
      const symbol = checker.getPropertyOfType(type, name);

      if (symbol === undefined) {
        throw new Error(`${what} ${name}.`);
      }

      return [name, elementType(checker, checker.getTypeOfSymbol(symbol))];
    }));

  // The events of an element, by their names: the `E` of its first `addEventListener(type: K, listener: (event:
  // E[K]) => void)`, which is the component library's (`EventListeners`), before the DOM's own.
  const eventsOf = (element: Type): Type | undefined => {
    const method = checker.getPropertyOfType(element, 'addEventListener');
    const [signature] = method === undefined
      ? []
      : checker.getSignaturesOfType(checker.getTypeOfSymbol(method), SignatureKind.Call);
    const [listener] = signature === undefined
      ? []
      : checker.getSignaturesOfType(checker.getParameterType(signature, 1), SignatureKind.Call);
    const event = listener === undefined ? undefined : checker.getParameterType(listener, 0);

    return event !== undefined && isIndexedAccessType(event) ? event.getObjectType() : undefined;
  };

  return Object.fromEntries(
    Object.entries(members).map(([tag, { props, events }]) => {
      const tagSymbol = checker.getPropertyOfType(tags, tag);

      if (tagSymbol === undefined) {
        throw new Error(`<${tag}> is not in HTMLElementTagNameMap.`);
      }

      const element = checker.getTypeOfSymbol(tagSymbol);
      const eventMap = events.length === 0 ? undefined : eventsOf(element);

      if (events.length > 0 && eventMap === undefined) {
        throw new Error(`<${tag}>: its type has no typed events.`);
      }

      return [tag, {
        props: typesOf(element, props, `<${tag}>: its type has no property`),
        events: eventMap === undefined ? {} : typesOf(eventMap, events, `<${tag}>: its type has no event`),
      }];
    }),
  );
}

// --- The React and the Vue components ---

/** A prop of a component. */
type ComponentProp = {
  readonly name: string;
  /** Its type as declared (without the `undefined` of an optional prop). */
  readonly type: ElementType;
  readonly optional: boolean;
  /** Its TSDoc; `''` without one. */
  readonly description: string;
};

/** A component of the package for a framework. */
type ComponentApi = {
  readonly name: string;
  /** The props' type as the code names it (`ButtonProps`). */
  readonly propsType: string;
  /** Its TSDoc; `''` without one. */
  readonly description: string;
  /** Its props, with the listeners of its events (`onNavigate`). */
  readonly props: readonly ComponentProp[];
  /** The names of its slots, the default one as `default`; only of a Vue component that has some. */
  readonly slots?: readonly string[];
};

/** The reference of a framework's components (`react.json`, `vue.json`). */
type ComponentReference = {
  readonly module: string;
  readonly components: readonly ComponentApi[];
};

// A type as text, and what an alias stands for (`InTypeAlias`: the type as its alias's declaration writes it, not the
// alias's name).
function elementType(checker: Checker, type: Type): ElementType {
  const text = checker.typeToString(type, undefined, TYPE_FORMAT);
  const resolved = checker.typeToString(type, undefined, TYPE_FORMAT | TypeFormatFlags.InTypeAlias);

  return resolved === text ? { text } : { text, resolved };
}

// A prop's type as declared: the type of the symbol has `| undefined` for an optional prop, and an alias in a union is
// lost (`ReactNode | undefined` is written out).
function declaredType(checker: Checker, prop: TypeSymbol, project: Project): ElementType {
  const declaration = prop.valueDeclaration?.resolve(project) as
    | { type?: Parameters<Checker['getTypeFromTypeNode']>[0] }
    | undefined;

  return elementType(
    checker,
    declaration?.type === undefined
      ? checker.getTypeOfSymbol(prop)
      : checker.getTypeFromTypeNode(declaration.type),
  );
}

// The type of an optional prop without its `undefined`; the alias of what is left is kept (`ButtonVariant | undefined`).
function givenType(checker: Checker, type: Type): ElementType {
  const given = isUnionType(type) ? type.getTypes().filter((each) => (each.flags & TypeFlags.Undefined) === 0) : [];

  if (given.length === 0 || !isUnionType(type) || given.length === type.getTypes().length) {
    return elementType(checker, type);
  }

  if (given.length === 1) {
    return elementType(checker, given[0]!);
  }

  const text = checker.typeToString(type, undefined, TYPE_FORMAT).replace(/ \| undefined\b/, '');

  return /^[A-Z]\w*$/.test(text)
    ? { text, resolved: given.map((each) => checker.typeToString(each, undefined, TYPE_FORMAT)).sort().join(' | ') }
    : { text };
}

/**
 * The React components of the entry `rootFile` (in the program with the options of the tsconfig `configFile`): its
 * exported functions and constants with a capital name whose first parameter's type is named `…Props`; their props in
 * the order of that type, without those of every HTML element (React's own types).
 */
function reactComponents(configFile: string, rootFile: string): ComponentApi[] {
  return componentsOf(configFile, rootFile, (checker, type) => {
    const [signature] = checker.getSignaturesOfType(type, SignatureKind.Call);

    return signature === undefined || signature.parameters.length === 0
      ? undefined
      : { props: checker.getParameterType(signature, 0) };
  }, declaredType);
}

/**
 * The Vue components of the entry `rootFile`: its exported constants with a capital name that are constructed with props
 * whose type is named `…Props` (Vue's own props beside them left out); their props in the order of that type, and the
 * slots of their instances (`$slots`).
 */
function vueComponents(configFile: string, rootFile: string): ComponentApi[] {
  return componentsOf(configFile, rootFile, (checker, type) => {
    const [signature] = checker.getSignaturesOfType(type, SignatureKind.Construct);

    if (signature === undefined || signature.parameters.length === 0) {
      return undefined;
    }

    const given = checker.getParameterType(signature, 0);
    const slots = checker.getPropertyOfType(checker.getReturnTypeOfSignature(signature), '$slots');

    return {
      // Without what Vue gives every component: `UiComponent<ButtonProps, 'default'>`, or a constructor with
      // `DataTableProps<Row> & VNodeProps & …`.
      props: type.getAliasTypeArguments()[0] ?? (isIntersectionType(given) ? given.getTypes()[0]! : given),
      slots: slots === undefined
        ? []
        : checker.getPropertiesOfType(checker.getTypeOfSymbol(slots)).map(({ name }) => name),
    };
    // Not as declared: the props of a field are those of generic types (`FieldModel<V>`).
  }, (checker, prop) => givenType(checker, checker.getTypeOfSymbol(prop)));
}

// The components among an entry's exports: those with a capital name whose props' type (`apiOf`: of an export's type) is
// named `…Props`. `propTypeOf`: the type of a prop.
function componentsOf(
  configFile: string,
  rootFile: string,
  apiOf: (checker: Checker, type: Type) => { props: Type; slots?: readonly string[] } | undefined,
  propTypeOf: (checker: Checker, prop: TypeSymbol, project: Project) => ElementType,
): ComponentApi[] {
  using api = new API();
  using program = api.createProgram([rootFile], api.parseConfigFile(configFile).options);

  const project = program.getProject();
  const checker = project.checker;
  const module = checker.getSymbolOfSourceFile(rootFile);

  if (module === undefined) {
    throw new Error(`${rootFile} is not in the program.`);
  }

  return checker.getExportsOfModule(module).flatMap((exported): ComponentApi[] => {
    const symbol = (exported.flags & SymbolFlags.Alias) === 0 ? exported : checker.getAliasedSymbol(exported);

    // A function, or a constant made by a factory (`const TextField: (props: TextFieldProps) => ReactNode`).
    if (!/^[A-Z]/.test(exported.name) || (symbol.flags & (SymbolFlags.Function | SymbolFlags.Variable)) === 0) {
      return [];
    }

    const componentType = apiOf(checker, checker.getTypeOfSymbol(symbol));
    const propsType = componentType === undefined
      ? ''
      : checker.typeToString(componentType.props, undefined, TYPE_FORMAT);

    if (componentType === undefined || !/Props(<.*>)?$/.test(propsType)) {
      return [];
    }

    const { props, slots = [] } = componentType;

    return [{
      name: exported.name,
      propsType,
      description: symbol.getDocumentationComment(checker),
      props: checker.getPropertiesOfType(props).filter((prop) => !isReactsOwn(prop)).map((prop) => ({
        name: prop.name,
        type: propTypeOf(checker, prop, project),
        optional: (prop.flags & SymbolFlags.Optional) !== 0,
        description: prop.getDocumentationComment(checker),
      })),
      ...(slots.length === 0 ? {} : { slots }),
    }];
  });
}

// Whether React's types declare the prop (`title`, `onKeyDown`), not this package's.
function isReactsOwn(prop: TypeSymbol): boolean {
  return prop.declarations?.[0]?.path.includes('/@types/react/') === true;
}

// --- The command ---

// The script is checked without the DOM's types: what it uses of the page.
type ElementClass = abstract new() => object;

type PageWindow = Record<string, unknown> & {
  customElements: { define(tag: string, type: ElementClass, options?: unknown): void };
};

// jsdom ships no types.
type JsdomModule = {
  JSDOM: new(html: string, options: { url: string }) => { window: PageWindow };
};

// The page's globals as the script's own, for the library's modules, and what they ask of the page beyond jsdom
// while they load (the tests' stand-in of the same name).
function prepareDom(window: PageWindow): void {
  const target = globalThis as Record<string, unknown>;

  for (const key of Object.getOwnPropertyNames(window)) {
    if (!(key in target)) {
      Object.defineProperty(target, key, { configurable: true, writable: true, value: window[key] });
    }
  }

  target['ResizeObserver'] ??= class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
}

async function main(): Promise<void> {
  const root = join(import.meta.dirname, '..');
  const { JSDOM } = createRequire(import.meta.url)('jsdom') as JsdomModule;
  const { createServer } = await import('vite');
  const { window } = new JSDOM('<!doctype html>', { url: 'http://localhost/' });

  prepareDom(window);

  // Every tag the entry defines, with its class.
  const defined: { tag: string; type: ElementClass }[] = [];
  const define = window.customElements.define.bind(window.customElements);

  window.customElements.define = (tag, type, options) => {
    defined.push({ tag, type });
    define(tag, type, options);
  };

  const server = await createServer({
    root,
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });

  try {
    const library = await server.ssrLoadModule(`/${LIBRARY}`) as {
      declarationOf: (type: ElementClass) => ElementDeclaration | undefined;
    };

    await server.ssrLoadModule(`/${ENTRY}`);

    const declared = defined.flatMap(({ tag, type }) => {
      const declaration = library.declarationOf(type);

      // The registered class is an unnamed subclass of the element's (`defineUiElement`).
      const className = type.name === '' ? (Object.getPrototypeOf(type) as { name: string }).name : type.name;

      return declaration === undefined ? [] : [{ tag, className, declaration }];
    });

    const types = elementTypes(
      join(root, 'tsconfig.json'),
      join(root, ENTRY),
      Object.fromEntries(declared.map(({ tag, declaration }) => [tag, {
        props: declaration.props.map(({ name }) => name),
        events: declaration.events.map(({ name }) => name),
      }])),
    );

    const elements = declared.map((each): ElementEntry => ({
      ...each,
      types: types[each.tag] ?? { props: {}, events: {} },
    }));

    const folder = join(root, OUTPUT_FOLDER);

    mkdirSync(folder, { recursive: true });
    writeFileSync(
      join(folder, 'custom-elements.json'),
      `${JSON.stringify(elementsManifest(elements, ENTRY), null, 2)}\n`,
    );
    writeFileSync(join(folder, 'elements.md'), elementsMarkdown(elements));

    const react: ComponentReference = {
      module: REACT_ENTRY,
      components: reactComponents(join(root, 'tsconfig.json'), join(root, REACT_ENTRY)),
    };

    const vue: ComponentReference = {
      module: VUE_ENTRY,
      components: vueComponents(join(root, 'tsconfig.json'), join(root, VUE_ENTRY)),
    };

    writeFileSync(join(folder, 'react.json'), `${JSON.stringify(react, null, 2)}\n`);
    writeFileSync(join(folder, 'vue.json'), `${JSON.stringify(vue, null, 2)}\n`);

    console.log(
      `${elements.length} of ${defined.length} registered elements declare themselves, `
        + `${react.components.length} React and ${vue.components.length} Vue components: ${OUTPUT_FOLDER}/`,
    );
  } finally {
    await server.close();
  }
}

if (import.meta.main) {
  await main();
}
