import type { RowPage, RowQuery, RowSource } from 'picoui';

import type { AnyEntity, DataProvider, FindQuery, ValuesOf, WhereOf } from '../../api/index.js';
import type { DataState } from '../../data/data-cache.js';
import type { DataChanges } from '../../data/data-changes.js';
import type { ListState, RecordState } from '../../data/states.js';
import type { FieldsOf, FormSource } from '../../form/typed-form.js';
import type { GroupedRecords } from '../../list/ordered-list.js';
import type { FlowOptionsOf, RecordFlowsOf } from '../../record/flows.js';
import type { EntityListIn, EntityRecordIn } from '../../shared/typed-views.js';
import type { KitTexts } from '../../texts/texts.js';
import type { ViewComponent, ViewContent } from './content.js';
import type { FormContentProps, FormHandle, FormOptions, OpenFormOptions } from './form.js';

export type { AppKit, ElementKit, EntityListView, EntityRecordView, FlowOptions, LinkTarget, RecordFlows };

/**
 * Where a link leads: an entity's list or records, or a page of the app's own, by its component.
 */
type LinkTarget = AnyEntity | ViewComponent;

/**
 * What a form's flow says besides the entity's own: values set and not shown, start values, its
 * fields, its title.
 */
type FlowOptions = FlowOptionsOf<ViewContent, ViewComponent<FormContentProps<never>>>;

/**
 * The flows of records, with their dialogs, toasts and refreshes; each resolves whether it was
 * done.
 */
type RecordFlows = RecordFlowsOf<ViewContent, ViewComponent<FormContentProps<never>>>;

/**
 * A list of the kit's in a view of the app's own: the entity, and what of it is not the kit's choice.
 */
type EntityListView<E extends AnyEntity> = EntityListIn<E, ViewContent>;

/** A record of the kit's in a view of the app's own: the entity, the record's id, its fields. */
type EntityRecordView<E extends AnyEntity> = EntityRecordIn<E, ViewContent>;

/**
 * The app for a component of its own: its data, its links, its flows. What `record`, `list`, `data`
 * and `orderedList` give is loaded and cached, and kept up to date: they are called while the
 * component renders, as often as it renders and in any order, and it renders again after each
 * change.
 */
type AppKit = {
  /** The texts in the app's language. */
  readonly texts: KitTexts;
  /** The data provider's changes, each followed by a refresh of what depends on it. */
  readonly changes: DataChanges;
  /**
   * What the kit's buttons do: New, Edit, Delete and the actions, with their dialogs and toasts.
   */
  readonly flows: RecordFlows;

  /** A record of an entity. */
  record<E extends AnyEntity>(entity: E, id: string): RecordState<E>;
  /** The records of an entity a query finds. */
  list<E extends AnyEntity>(entity: E, query?: FindQuery<E>): ListState<E>;
  /** Data of the app's own (several lists, a summary) under its key, which depends on entities. */
  data<T>(
    key: readonly unknown[],
    load: (data: DataProvider, signal: AbortSignal) => Promise<T>,
    dependsOn: readonly AnyEntity[],
  ): DataState<T>;
  /**
   * The records of one parent that have an order of their own, in their groups; `undefined` while
   * they load first.
   */
  orderedList<E extends AnyEntity>(
    entity: E,
    options: { readonly where: WhereOf<E>; readonly group?: keyof E['fields'] & string },
  ): GroupedRecords<E> | undefined;

  /**
   * The source of a table of the app's own (picoui's data table): rows made of the app's data,
   * cached and refreshed like `data`; the same source for the same key.
   */
  dataSource<Row>(
    key: readonly (string | number)[],
    load: (data: DataProvider, query: RowQuery, signal: AbortSignal) => Promise<RowPage<Row>>,
    dependsOn: readonly AnyEntity[],
  ): RowSource<Row>;
  /**
   * The kit's list of an entity as a part of the component; one with other conditions (`where`) is
   * another list.
   */
  entityList<E extends AnyEntity>(options: EntityListView<E>): Node;
  /**
   * A record as a part of the component: its fields, and with "Edit" its form in their place; one
   * with another `id` starts anew.
   */
  entityRecord<E extends AnyEntity>(options: EntityRecordView<E>): Node;

  /**
   * The address of a list, a record, one of its tabs or a page of the app's own, for a link;
   * `undefined`: no page.
   */
  hrefOf(to: LinkTarget, id?: string, tab?: string): string | undefined;
  /** Goes there. */
  navigateTo(to: LinkTarget, id?: string, tab?: string): void;

  /**
   * A form of fields or of an entity in a dialog. Resolves with the values once `submit` is done
   * (the dialog stays open, with the backend's messages, while it fails), `undefined` when
   * canceled.
   */
  openForm<const S extends FormSource>(
    source: S,
    options: OpenFormOptions<FieldsOf<S>>,
  ): Promise<ValuesOf<FieldsOf<S>> | undefined>;
};

/**
 * The app for a custom element (`kitOf(this)`): what a function component gets, and forms, which
 * have a state.
 */
type ElementKit = AppKit & {
  /**
   * A form in the element, made once: in a field of its class. The element renders again with each
   * change of it.
   */
  form<const S extends FormSource>(source: S, options?: FormOptions<FieldsOf<S>>): FormHandle<FieldsOf<S>>;
};
