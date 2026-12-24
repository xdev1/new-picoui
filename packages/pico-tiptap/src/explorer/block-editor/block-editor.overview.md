# Block editor

A form field for a longer text made of blocks, as in Notion: a `/` opens a menu of them, a grip moves them. Its value is
HTML or JSON. The editor in it is [Tiptap](https://tiptap.dev), with the package `pico-tiptap`.

## Live demo

```html live
<ui-block-editor
  label="Page"
  rows="14"
  placeholder="Write, or type / for blocks"
  value="<h1>Summer campaign</h1><p>We start on <strong>June 1</strong>. Type a / in a new line, drag a block by its grip, or select a text.</p><h2>Steps</h2><ol><li><p>Texts and images</p></li><li><p>The <a href='https://example.com'>landing page</a></p></li><li><p>Newsletter</p></li></ol><blockquote><p>Keep it short.</p></blockquote><p></p>"
></ui-block-editor>
```

```ts live
import { mediaLibrary, uploadImage } from './server.js';

const editor = document.querySelector('ui-block-editor')!;

editor.pickImage = () => mediaLibrary[0];
editor.uploadImage = uploadImage;
```

## When to use

- A whole page the user writes and rearranges: a wiki, notes, documentation.

When not:

- A text of some lines in a form, with a toolbar everyone knows: the [rich text editor](#rich-text-editor).
- Plain text: the [textarea field](#inputs/textarea).

## Installing

```sh
npm install pico-tiptap @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extension-image
```

- The element: `import 'pico-tiptap/block-editor'` registers `<ui-block-editor>`.
- React and Vue: the component `BlockEditor` of `pico-tiptap/react` and `pico-tiptap/vue`.

## Features

- **The menu of the blocks**: `/`, then a name; those you choose, in your order. See [Blocks](#block-editor/blocks).
- **Your blocks**: an entry of your own gets the editor. See [Own blocks](#block-editor/own-blocks).
- **A handle beside each block**: a plus for a new one below, a grip to drag it, a click on it for its menu (turn into, move,
  duplicate, delete). An item of a list is a block too.
- **A toolbar above a selected text**. See [Toolbar](#block-editor/toolbar).
- **HTML or JSON** as its value. See [As JSON](#rich-text-editor/as-json).
- **Images**: chosen your way, pasted or dropped. See [Images](#block-editor/images).
- Everything else is as in the [rich text editor](#rich-text-editor): the form, `pickLink`, `extensions`.

## Properties

Beside those both editors have (`value`, `format`, `rows`, `maxRows`, `pickImage`, `pickLink`, `uploadImage`, `extensions`,
`contentStyles`, `editor`, and every field's; see the [rich text editor](#rich-text-editor/overview/properties)):

| Property  | What it is                                                                             |
| --------- | -------------------------------------------------------------------------------------- |
| `blocks`  | The entries of the `/` menu, in their order: names, own blocks.                        |
| `toolbar` | The tools above a selected text, like the rich text editor's: names, `'\|'`, own ones. |

The blocks by their names: `paragraph`, `heading1`, `heading2`, `heading3`, `bulletList`, `orderedList`, `blockquote`,
`codeBlock`, `horizontalRule`, `image` (only with `pickImage` or `uploadImage`).

## Keyboard

| Key                                          | What it does                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| `/`                                          | The menu of the blocks; typing narrows it, Enter chooses, Escape closes |
| Alt+↑, Alt+↓                                 | Moves the block with the cursor                                         |
| Alt+F10                                      | The menu of the block; with a selected text into the toolbar            |
| `#`, `-`, `1.`, `>` or ` ``` `, then a space | A heading, a list, a quote, a code block                                |

The rest is as in the [rich text editor](#rich-text-editor/overview/keyboard).

## Good to know

- HTML from a browser is never to be trusted: a server cleans it before it shows it to others.
- The blocks have no ids, neither in HTML nor in JSON.
- On a touch screen the handle is beside the block with the cursor.
