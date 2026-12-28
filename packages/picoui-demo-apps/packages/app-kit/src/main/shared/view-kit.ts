import type { AnyAction, AnyEntity, BaseRecord, DataProvider, SavedFilterStore } from '../api/index.js';
import type { DataCache } from '../data/data-cache.js';
import type { RecordFlowsOf } from '../record/flows.js';
import type { ValueContent } from '../record/value-content.js';
import { valueContentOf } from '../record/value-content.js';
import type { HashRouter } from '../router/hash-router.js';
import { pathFrom } from '../router/paths.js';
import type { KitTexts } from '../texts/texts.js';
import type { Relation } from './model.js';
import type { FieldViewOf, ListViewOf } from './views.js';
import { pathOfView } from './views.js';

export type { AnyRecord, ShownField, Values, ViewKit, ViewModule };
export { isAllowed, pathOfRecord, showField, shownField };

type Values = Readonly<Record<string, unknown>>;

type AnyRecord = BaseRecord & Values;

/** A field of a record as a label and what it shows. */
type ShownField<C> = { readonly key: string; readonly label: string; readonly value: C };

/** What a view needs to know of an entity's module. */
type ViewModule<C> = {
  /** The start of its paths. */
  readonly key: string;
  readonly icon?: C | undefined;
  readonly list: ListViewOf<FieldViewOf<C>>;
};

/**
 * What the models of the views need of their app and their stack; the same object until something of it is another
 * one. `C` is what the stack renders.
 */
type ViewKit<C> = {
  readonly data: DataProvider;
  readonly cache: DataCache;
  readonly texts: KitTexts;
  readonly router: HashRouter;
  readonly flows: RecordFlowsOf<C>;
  readonly savedFilters: SavedFilterStore | undefined;
  /** An entity's module; `undefined` for one without. */
  moduleOf(entity: AnyEntity): ViewModule<C> | undefined;
  /** The relations of the domain that point to an entity. */
  relationsTo(entity: AnyEntity): readonly Relation[];
  /** A value as the stack's content. */
  show(content: ValueContent): C;
  /** Fields with their labels, one below the other. */
  showFields(fields: readonly ShownField<C>[]): C;
  /** A component of the app's that shows a record, as the stack's content; only the stack knows what it is. */
  showRecord(component: object, record: AnyRecord): C;
};

/** The path of a record's page; `undefined` for an entity without a module. */
function pathOfRecord<C>({ moduleOf }: ViewKit<C>, entity: AnyEntity, id: string): string | undefined {
  const module = moduleOf(entity);

  return module === undefined ? undefined : pathFrom(module.key, id);
}

/** What a place shows of a record: the app's own `render`, else the field's value by its type. */
function showField<C>(kit: ViewKit<C>, entity: AnyEntity, view: FieldViewOf<C>, record: AnyRecord): C {
  if (typeof view !== 'string') {
    return view.render(record as never);
  }

  const hrefOf = (target: AnyEntity, id: string) => {
    const path = pathOfRecord(kit, target, id);

    return path === undefined ? undefined : kit.router.hrefOf(path);
  };

  return kit.show(valueContentOf(entity, view, record, kit.texts, hrefOf));
}

/** A field's label with what a place shows of it. */
const shownField = <C>(
  kit: ViewKit<C>,
  entity: AnyEntity,
  view: FieldViewOf<C>,
  record: AnyRecord,
): ShownField<C> => ({
  key: pathOfView(view),
  label: kit.texts.label(entity.name, pathOfView(view)),
  value: showField(kit, entity, view, record),
});

/** Whether an action is possible on a record: by the user's rights and by the action's own condition. */
const isAllowed = (action: AnyAction, record: AnyRecord): boolean =>
  record.can[action.name] !== false && (action.when?.(record as never) ?? true);
