export type { DescriptionListElement };

/**
 * A list of labels with their values, e.g. a record's fields: the labels in a column as wide as the
 * longest one, aligned to its end, each value beside its label. Its entries are its item elements.
 *
 * @tagname ui-description-list
 * @slot - The entries: its item elements.
 * @csspart list - The grid of the entries.
 */
declare class DescriptionListElement extends HTMLElement {}
