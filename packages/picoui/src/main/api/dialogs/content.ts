export type { DialogContent };

/**
 * What a dialog shows in one of its places (the title, the content, the icon, a note): a text, or a DOM node the app
 * keeps and changes itself. A place whose value is the same node again is left alone, so an input the user has typed
 * into survives a new render.
 */
type DialogContent = Node | string | null | undefined;
