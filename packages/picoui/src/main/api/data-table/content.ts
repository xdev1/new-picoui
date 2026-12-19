export type { TableContent, TableText, TextContent };

/** What the app renders into the table: a text, or a DOM node of its own. */
type TableContent = string | Node;

/** A text of the app: fixed, or a function, called again when the language changes. */
type TableText = string | (() => string);

/**
 * A text or content of the app's own: fixed, or a function, called again when the language changes.
 */
type TextContent = string | (() => TableContent);
