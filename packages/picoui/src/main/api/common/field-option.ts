export type { FieldOption, FieldOptionLoader };

/** An option of a select, combo or autocomplete field. */
type FieldOption = {
  /** What the form gets, and the option's identity. */
  value: string;
  /** What the user sees: in the list, in the input, on a chip. */
  label: string;
  /** A second line in the list, dimmed. */
  description?: string | undefined;
  /** Cannot be picked; the keyboard skips it. */
  disabled?: boolean | undefined;
};

/**
 * Loads the options of an autocomplete field for the typed text; it filters itself. `signal` aborts
 * when a newer text comes, the list closes or the field goes away.
 */
type FieldOptionLoader = (query: string, signal: AbortSignal) => Promise<readonly FieldOption[]>;
