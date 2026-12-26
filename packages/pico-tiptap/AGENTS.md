# pico-tiptap

Two form fields of picoui for formatted text, on the editor Tiptap. Their value is HTML, or JSON.

- `<ui-rich-text-editor>` (`RichTextEditorElement`; React's and Vue's `RichTextEditor`): a text with a toolbar above it.
- `<ui-block-editor>` (`BlockEditorElement`, `BlockEditor`): a text made of blocks, without a toolbar on top.

How code, styles, texts and docs are written: picoui's `CONVENTIONS.md` (`packages/picoui`).

## The package

- A package of its own, as picoui has no dependency. Tiptap (`@tiptap/core`, `pm`, `starter-kit`, `extension-image`),
  `picoui`, and for their entries React and Vue are peer dependencies: an app's own extensions need the same Tiptap.
- Built on picoui's internal entries (`picoui/internal`, `picoui/react/internal`, `picoui/vue/internal`), which may change with
  every version: so a release needs exactly the version of picoui released with it (the root's `scripts/release.ts`).
- The entries: `pico-tiptap` (the classes, `defaultToolbar`, `defaultBlocks`, `defaultSelectionToolbar`, the types;
  registers nothing), `/rich-text-editor` and `/block-editor` (each registers its tag), `/react`, `/vue`, `/locales/*.json`.
- Only what Tiptap has under the MIT license; an icon copied into `icons.ts` has its entry in `THIRD-PARTY-NOTICES.md`.

## Both fields

- What they share is one class, `EditorController`: the value, the form, the validity, the links, the images, the frame.
  What a field shows around the text is its `EditorSurface`: its extensions, its render, the target of Alt+F10. No common
  base class.
- Like picoui's other fields: the label, the description, the message, the user-invalid rule, `error`, `required`, the
  form's reset, a disabled fieldset, the form layout's labels, the provider's theme and texts.
- `value`: HTML (or JSON, see `format`); `''` for a text of only empty paragraphs, so `required` and the app see one empty value. Not sanitized:
  what the user pastes goes through Tiptap's schema, but a server never trusts it.
  - Set by the app: no event, and no step to undo.
- `format` (`RichTextFormat`, reflected): `html` (the default) or `json`: the value, so also the form's and the start
  value, is Tiptap's document as a JSON text. One value in one format: no second property beside it.
  - A text, not an object: a form sends texts, and a framework compares them.
  - As with HTML, of a node or mark the editor does not know only the text stays. A value that is no such document shows
    an empty text, and an error is logged; the value stays until the user changes the text.
  - It is said once, at the start. Changed later, the field reads its value in the new format: nothing is converted, the
    app changes the value with it.
- `rows` (4) and `maxRows`: like the textarea's; it grows with its text, then the text scrolls.
  - The text fills its frame: an app that gives the frame a height (`::part(frame)`, e.g. `flex: 1 1 0` in a host of
    a given height) gets a text as high, which scrolls; `rows` is still its least height.
- `input` on each change by the user, `change` when they left the field after one. The focus is not gone while a dialog
  of a tool is open.
- `readOnly`: only the text, without a toolbar or a handle.
- No `maxLength`: the length of HTML says nothing to a user. An app counts by an extension of Tiptap's.
- `contentStyles`: the app's CSS for the text, in the shadow root (e.g. for a node of an own extension).
- `editor`: Tiptap's own, for everything the fields have no API for.

## The toolbar

The rich text editor's; the block editor's above a selected text has the same tools and keys.

- `toolbar`: a list of the field's own tools by name, `'|'`, and the app's tools as objects (`RichTextCustomTool`: with
  `onSelect` a button, with `menu` a menu button). An unknown name is left out, so are separators with nothing between.
- An app's tool gets the `editor`: no second set of commands of our own.
- After `onSelect`, also an async one with a dialog in it, the focus goes back into the text, its selection is kept.
- Undo and redo without a step are only `aria-disabled`: disabled, they would lose the focus.
- One tab stop, after the text; Alt+F10 leads from the text into it, the arrows move, Escape leads back.

## The block editor

- A block is a node of the text's top level, or an item of a list, however deep: what the user moves as one. A list as a
  whole is none.
- The value is the same as the rich text editor's: no ids, no block of its own that only this editor could read.
- The `/` menu: opened by a `/` at a line's start or after a space, narrowed by what is typed after it. The focus stays in
  the text (`aria-activedescendant`); Up and Down, Enter or Tab, Escape. Not in a code block.
  - No fixed height: like picoui's menus it scrolls only where neither side has room for all its entries.
  - `blocks`: its entries in their order, names or the app's (`BlockEditorCustomBlock`, whose `onSelect` gets the
    `editor`). An unknown name is left out; `image` shows only where an image can come from, like the toolbar's tool.
- The handle: beside the block under the pointer, else the cursor's (so on a touch screen). Out of the Tab order.
  - The plus: a new block below, with the menu open, without a `/` in the text.
  - The grip: dragged, it moves the block (a line shows where to); clicked, it opens the block's menu: turn into, move,
    duplicate, delete.
- An item dragged out of its list becomes a list of its own; a list without items goes.
- Alt+Up and Alt+Down move the cursor's block beside those of its own level. Alt+F10 opens the block's menu; with a
  selected text it leads into the toolbar.
- `toolbar`: the tools above a selected text; not for a selected image, and none with an empty list.
- An empty line with the cursor says how to get the menu (`blockHint`); an empty text shows the `placeholder` instead.
- The menu, the handle and the dragging are this package's: no extension of Tiptap's beyond the basic set.
- Not in it: to-do lists, columns, tables, blocks that fold, until an app needs them; an app adds a node by `extensions`
  and its entry by `blocks`.

## Links and images

- Choosing one is the app's to replace: `pickLink`, `pickImage` (a function that gives the link or the image, or nothing
  when canceled). Without `pickLink` a small dialog of the field's own (also Ctrl+K or ⌘K).
- `uploadImage` stores a file: pasted, dropped, or, without `pickImage`, chosen in the browser's dialog.
- The image tool shows only with one of the two: without them there is nowhere an image could come from.
- A running upload: the image pale in the text, not in the value, the field invalid (`badInput`) meanwhile. A failed one:
  the image goes, a dialog tells the user, the error is logged. It is aborted when the field leaves the page.
- A paste that has plain text too is text, though it has an image: office programs add a picture of what was copied.
- An image's address may be `data:`: it is the app's.

## Extensions

- The basic set (`StarterKit`) and the image, then the app's `extensions`. One with the name of a built-in one takes its
  place, so an app configures it anew. Another list makes the editor anew, with the value.
- `trailingNode` is off: it would add an empty paragraph to the value.

## How it works

- The editor is in the shadow root. Tiptap's `injectCSS` is off: it puts ProseMirror's CSS into the page, which does not
  reach there; what is needed of it is in `styles.ts`.
- In the rich text editor's DOM the text comes before the toolbar, which CSS shows above it (`order: -1`): so the field's focus, by a label or
  an invalid form, goes into the text.
- `.ProseMirror` scrolls itself: an element around it that scrolls would be focusable, and take that focus.
- The editor lives while the field is in the page; it goes a microtask after the field left, so a move keeps it.
- `commands.focus()` of Tiptap focuses with the next frame; where the focus must be there at once, `editor.view.focus()`.
- The `/` menu and the toolbar above a text are popovers in the top layer, placed by CSS at an empty element that is put
  where the text is.
- Their texts: the namespace `uiTiptap`, the English master in `texts/en.ts`, the messages in `locales/`.

## Layout

- `src/main/`:
  - Both fields: `editor-controller.ts`, `toolbar.ts` (the tools), `toolbar-view.ts` (a row of them, with its keys),
    `links.ts`, `link-dialog.ts`, `image-uploads.ts`, `text-value.ts` (the value's two formats), `styles.ts`, `icons.ts`, `texts/`, `api.ts` (the types).
  - `rich-text-editor-element.ts`.
  - `block-editor-element.ts`, `blocks.ts` (what a block is, moving and turning it; no DOM), `slash-menu.ts`,
    `block-handle.ts`, `selection-toolbar.ts`.
  - The entries: `index.ts`, `rich-text-editor.ts`, `block-editor.ts`, `react.ts`, `vue.ts`.
- `src/test/`: in Chromium only (an editor needs a real selection).
- `npm run build` needs the built picoui (its type declarations), so the root's builds that first.
- `explorer-pages.ts`: the pages "Rich text editor" and "Block editor" for picoui's explorer, in the category `editors`;
  their Markdown is in `src/explorer/<page>/`, `src/explorer/register.ts` registers both tags (see picoui's `AGENTS.md`,
  "Explorer").
