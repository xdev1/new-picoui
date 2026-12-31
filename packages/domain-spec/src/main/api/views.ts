import type { WhereOf, WhereTree } from './conditions.js';
import type { FiltersOf, Page, UserRecord } from './data.js';
import type { FilterDefinition } from './domain.js';
import type {
  AnyEntity,
  At,
  DomainEntity,
  EntityMap,
  KnownBy,
  NameOf,
  Path,
  RelationName,
  SeenRecordOf,
  Sort,
  TargetName,
} from './entity.js';
import type { FieldValue } from './fields.js';
import type { Id } from './values.js';

export type { PageOf, PathOf, RelationOf, SortOf, TargetOf, ValueAtPath, ViewRecordOf, ViewWhereOf };

// The types of a query and a record by an entity of a domain alone: a view gets no more than that.

type EntitiesOf<E extends DomainEntity> = KnownBy<E> extends { readonly entities: infer M extends EntityMap } ? M
  : never;

type FilterIn<E extends DomainEntity> = KnownBy<E> extends { readonly filters: infer X extends FilterDefinition } ? X
  : never;

type ActionIn<E extends DomainEntity> = KnownBy<E> extends { readonly actions: infer A extends string } ? A : never;

/** The paths of an entity's fields: its own, those within them, those of related records. */
type PathOf<E extends DomainEntity> = Path<EntitiesOf<E>, E>;

/** The type of the value at a path. */
type ValueAtPath<E extends DomainEntity, P> = At<EntitiesOf<E>, E, P>;

type RelationOf<E extends DomainEntity> = RelationName<EntitiesOf<E>, E>;

/** The entity a relation points to. */
type TargetOf<E extends DomainEntity, K extends keyof E['fields']> = EntitiesOf<E>[
  TargetName<EntitiesOf<E>, E['fields'][K]>
];

/** Conditions by path, and the entity's filters by their names; or these combined. */
type ViewWhereOf<E extends DomainEntity> = WhereTree<WhereOf<EntitiesOf<E>, E> & FiltersOf<FilterIn<E>, E>>;

type SortOf<E extends DomainEntity> = Sort<PathOf<E>>;

type RelatedPart<T extends AnyEntity> = { readonly id: Id<NameOf<T>> } & Partial<SeenRecordOf<T>>;

/**
 * A record as a view has it: what the view asked for of the related records, so each field of them may be missing.
 */
type ViewRecordOf<E extends DomainEntity> = Omit<UserRecord<EntitiesOf<E>, E, ActionIn<E>>, 'related'> & {
  readonly related: {
    readonly [K in RelationOf<E>]?: FieldValue<E['fields'][K]> extends readonly unknown[]
      ? readonly RelatedPart<TargetOf<E, K>>[]
      : RelatedPart<TargetOf<E, K>> | undefined;
  };
};

type PageOf<E extends DomainEntity> = Page<ViewRecordOf<E>> & { readonly can: { readonly create: boolean } };
