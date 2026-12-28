import type { AnyEntity } from './entity.js';
import type { EntityRules } from './rules.js';

export type { DomainSpec };

/**
 * The business of an app (`defineDomain()`): its entities and its rules, without any view. What a backend's adapter
 * needs, and what the app is built on.
 */
type DomainSpec = {
  readonly kind: 'domain';
  /** Every entity, also those only a relation or a rule names. */
  readonly entities: readonly AnyEntity[];
  /** What the business does by itself (`computedValues()`, `entityFilters()`, `onSave()`). */
  readonly rules: readonly EntityRules[];
};
