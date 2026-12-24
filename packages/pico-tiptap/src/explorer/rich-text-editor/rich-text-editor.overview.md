# Rich text editor

A form field for formatted text: headings, lists, links and images, with a toolbar. Its value is HTML or JSON. The editor in it
is [Tiptap](https://tiptap.dev). A small package of its own, `pico-tiptap`: picoui itself has no dependency.

## Live demo

```html live
<ui-rich-text-editor
  label="Description"
  description="Shown on the project's page."
  rows="9"
  value="<h2>Summer campaign</h2><p>We start on <strong>June 1</strong>, in three steps:</p><ol><li><p>Texts and images</p></li><li><p>The <a href='https://example.com'>landing page</a></p></li><li><p>Newsletter</p></li></ol><blockquote><p>Keep it short.</p></blockquote>"
></ui-rich-text-editor>
```

```ts live
import { mediaLibrary, uploadImage } from './server.js';

const field = document.querySelector('ui-rich-text-editor')!;

field.pickImage = () => mediaLibrary[0];
field.uploadImage = uploadImage;
```

## When to use

- A text whose structure matters to its readers: a description, an article, an email.

When not:

- A whole page of blocks to rearrange: the [block editor](#block-editor).
- Plain text, also over several lines: the [textarea field](#inputs/textarea).

## Installing

```sh
npm install pico-tiptap @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extension-image
```

- The element: `import 'pico-tiptap/rich-text-editor'` registers `<ui-rich-text-editor>`.
- React and Vue: the component `RichTextEditor` of `pico-tiptap/react` and `pico-tiptap/vue`.

## Features

- **A field like the others**: a label, `required`, `error`, the form's data, its reset. See [In a form](#rich-text-editor/in-a-form).
- **HTML or JSON** as its value. See [As JSON](#rich-text-editor/as-json).
- **Its own toolbar**: the tools you name, in your order. See [Toolbar](#rich-text-editor/toolbar).
- **Your tools**: a button or a menu that gets the editor. See [Own tools](#rich-text-editor/own-tools).
- **Your dialogs** for images and links. See [Choosing an image](#rich-text-editor/choosing-an-image).
- **Uploads**: an image is pasted or dropped, and shown until the server has it. See
  [Uploading images](#rich-text-editor/uploading-images).
- **Extensions** of Tiptap, with your CSS. See [Extensions](#rich-text-editor/extensions).

## Properties

Beside those of every field (`name`, `label`, `description`, `error`, `required`, `disabled`, `placeholder`, `readOnly`):

| Property        | Attribute  | What it is                                                                            |
| --------------- | ---------- | ------------------------------------------------------------------------------------- |
| `value`         | `value`    | The text; `''` without content. The attribute is the start value.                     |
| `format`        | `format`   | What the value is: `html` (the default), or `json`: Tiptap's document as a JSON text. |
| `rows`          | `rows`     | The least number of lines, `4` by default.                                            |
| `maxRows`       | `max-rows` | The most lines before it scrolls; none by default.                                    |
| `toolbar`       |            | The tools, in their order: names, `'\|'`, own tools.                                  |
| `pickImage`     |            | Your way to choose an image: `(current) => { src, alt }`, may be async.               |
| `pickLink`      |            | Your way to choose a link: `(current) => { href, text }`; the field's dialog without. |
| `uploadImage`   |            | Stores a file: `async (file, signal) => ({ src, alt })`.                              |
| `extensions`    |            | More extensions of Tiptap.                                                            |
| `contentStyles` |            | CSS for the text, e.g. for what an extension adds.                                    |
| `editor`        |            | Tiptap's editor (read only); `null` while the field is not in the page.               |

The tools by their names: `heading`, `bold`, `italic`, `underline`, `strike`, `code`, `bulletList`, `orderedList`,
`blockquote`, `codeBlock`, `horizontalRule`, `link`, `image`, `clearFormatting`, `undo`, `redo`.

## Keyboard

| Key                                 | What it does                                        |
| ----------------------------------- | --------------------------------------------------- |
| Ctrl+B, Ctrl+I, Ctrl+U              | Bold, italic, underline                             |
| Ctrl+K                              | The link at the cursor, or a new one                |
| Ctrl+Z, Ctrl+Shift+Z                | Undo, redo                                          |
| Tab, Shift+Tab                      | In a list: a level deeper or higher                 |
| Alt+F10                             | Into the toolbar; the arrows move in it, Escape out |
| `#`, `-`, `1.` or `>`, then a space | A heading, a list, a quote                          |

On a Mac ⌘ in place of Ctrl.

## Good to know

- HTML from a browser is never to be trusted: a server cleans it before it shows it to others.
- JSON is for your app's own use of the text; to show it, Tiptap's `generateHTML()` makes HTML of it, with the same
  extensions.
- The editor keeps only what it knows: other tags (or nodes) of a value are gone with the first change, their text stays. An
  extension adds a tag.
- While an image is uploading, the field is invalid, so a form is not sent without it.
- The text is in a shadow root: the page's CSS does not reach it, `contentStyles` does. Where you show the HTML, its look
  is your page's.
- Its texts are in the namespace `uiTiptap`; translations: `pico-tiptap/locales/de.json`.
