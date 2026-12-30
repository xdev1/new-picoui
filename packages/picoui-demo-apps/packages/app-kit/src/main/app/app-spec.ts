import type { AnyEntity, DomainSpec } from 'domain-spec';

import type { AppTexts } from '../api/index.js';
import type { FieldViewOf, ListViewOf, RecordPageView } from '../shared/views.js';

export type { AnyModuleOf, AppSpecOf, EntityModuleOf, PageModuleOf };

// An app as its description is read: `C` is what is rendered. An `object` that is nothing else
// is a component of the app's: its kind is React's matter. An icon is a CSS image or content.

/** An entity's module: its list and its record pages. */
type EntityModuleOf<C> = {
  readonly kind: 'entity';
  readonly entity: AnyEntity;
  readonly icon?: string | C;
  /** With a component: the module's page. */
  readonly list: ListViewOf<FieldViewOf<C>> & { readonly component?: object };
  /** Its fields in their order, or a component. */
  readonly form: object;
  readonly page: RecordPageView<C>;
  /** The page of a new record (`/meetings/new`), a component. */
  readonly create?: object;
};

/** A page of the app's own, with the pages below it by their path. */
type PageModuleOf<C> = {
  readonly kind: 'page';
  readonly component: object;
  readonly icon?: string | C;
  readonly pages: Readonly<Record<string, object>>;
};

type AnyModuleOf<C> = EntityModuleOf<C> | PageModuleOf<C>;

/** The app: its domain, its start page, its modules by their path, its texts. */
type AppSpecOf<C> = {
  readonly kind: 'app';
  readonly domain: DomainSpec;
  readonly title: string;
  readonly icon?: string | C;
  readonly home?: PageModuleOf<C>;
  readonly modules: Readonly<Record<string, AnyModuleOf<C>>>;
  readonly texts: AppTexts;
};
