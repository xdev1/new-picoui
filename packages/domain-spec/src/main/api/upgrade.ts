export type { DomainChange, DomainChanges, InstalledDomain, UpgradeStep };

/** What is installed in a backend: the domain it was last brought to, as `domainToJson()` gives it. */
type InstalledDomain = unknown;

/**
 * What an upgrade cannot work out from the two domains: an entity or a stored field of the
 * installed domain that the domain no longer has was renamed or is to go. Made by `rename()` and
 * `drop()`.
 */
type UpgradeStep =
  | { readonly kind: 'rename'; readonly entity: string; readonly field?: string; readonly to: string }
  | { readonly kind: 'drop'; readonly entity: string; readonly field?: string };

/**
 * One change of what a backend keeps, from the installed domain to the domain as it is. The
 * entities by their names of now; a field as the installed domain says it, where it is of that one.
 */
type DomainChange =
  | { readonly kind: 'renameEntity'; readonly from: string; readonly to: string }
  | { readonly kind: 'dropEntity'; readonly entity: string }
  | { readonly kind: 'addEntity'; readonly entity: string }
  | {
    readonly kind: 'renameField';
    readonly entity: string;
    readonly from: string;
    readonly to: string;
    /** The field as it was installed, as JSON. */
    readonly installed: unknown;
  }
  | { readonly kind: 'dropField'; readonly entity: string; readonly field: string; readonly installed: unknown }
  | { readonly kind: 'addField'; readonly entity: string; readonly field: string };

type DomainChanges = {
  /** In the order to make them: the entities renamed and dropped, then the fields, then what is new. */
  readonly changes: readonly DomainChange[];
  /** What cannot be done, a sentence each; with one, nothing is to be changed. */
  readonly refused: readonly string[];
};
