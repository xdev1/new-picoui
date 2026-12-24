import type { Editor } from '@tiptap/core';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

import type { ImageUploader } from './api.js';

export { ImageUploads, uploadExtension };

type Placeholder = { id: object; pos: number; url: string };

type PlaceholderChange = { add: Placeholder } | { remove: object };

// The places of the images on their way: no part of the text (no undo, not in the value), but they move with it.
const placeholders = new PluginKey<DecorationSet>('richTextUploads');

function placeholderPlugin(onFiles: (files: readonly File[], pos: number | null) => boolean): Plugin<DecorationSet> {
  return new Plugin<DecorationSet>({
    key: placeholders,
    state: {
      init: () => DecorationSet.empty,
      apply(transaction, before) {
        const moved = before.map(transaction.mapping, transaction.doc);
        const change = transaction.getMeta(placeholders) as PlaceholderChange | undefined;

        if (change === undefined) {
          return moved;
        }

        return 'add' in change
          ? moved.add(transaction.doc, [
            Decoration.widget(change.add.pos, () => previewOf(change.add.url), { id: change.add.id }),
          ])
          : moved.remove(moved.find(undefined, undefined, (spec) => spec['id'] === change.remove));
      },
    },
    props: {
      decorations: (state) => placeholders.getState(state),
      handlePaste: (_view, event) => onFiles(pastedImages(event.clipboardData), null),
      handleDrop(view, event, _slice, isMove) {
        const files = isMove ? [] : imagesOf(event.dataTransfer);

        return onFiles(files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? null);
      },
    },
  });
}

/** Tiptap's extension for the image files the user pastes or drops: `onFiles` says whether it takes them. */
function uploadExtension(onFiles: (files: readonly File[], pos: number | null) => boolean) {
  return Extension.create({
    name: 'richTextUploads',
    addProseMirrorPlugins: () => [placeholderPlugin(onFiles)],
  });
}

/** The uploads of one editor: a preview at the place of each until its image is there. */
class ImageUploads {
  readonly #editor: Editor;

  readonly #abort = new AbortController();

  readonly #onChange: () => void;

  readonly #onError: (error: unknown) => void;

  #running = 0;

  /** `onChange`: an upload started or ended; `onError`: one failed. */
  constructor(editor: Editor, onChange: () => void, onError: (error: unknown) => void) {
    this.#editor = editor;
    this.#onChange = onChange;
    this.#onError = onError;
  }

  get running(): boolean {
    return this.#running > 0;
  }

  /** Uploads the files one beside the other; their images come to `pos` (`null`: the cursor). */
  add(files: readonly File[], upload: ImageUploader, pos: number | null = null): void {
    files.forEach((file) => void this.#upload(file, upload, pos ?? this.#editor.state.selection.to));
  }

  /** The editor goes: what still runs is told, and what it gives is not wanted any more. */
  abort(): void {
    this.#abort.abort();
  }

  async #upload(file: File, upload: ImageUploader, pos: number): Promise<void> {
    const { signal } = this.#abort;
    const id = {};
    const url = URL.createObjectURL(file);

    this.#running++;
    this.#change({ add: { id, pos, url } });
    this.#onChange();

    try {
      const { src, alt } = await upload(file, signal);
      const place = signal.aborted ? undefined : this.#placeOf(id);

      // No place any more: the user deleted the text around it, or the field got another value.
      if (place !== undefined) {
        this.#change({ remove: id });
        this.#editor.commands.insertContentAt(place, { type: 'image', attrs: { src, alt: alt ?? null } }, {
          updateSelection: false,
        });
      }
    } catch (error) {
      if (!signal.aborted) {
        this.#change({ remove: id });
        this.#onError(error);
      }
    } finally {
      URL.revokeObjectURL(url);
      this.#running--;
      this.#onChange();
    }
  }

  #placeOf(id: object): number | undefined {
    return placeholders.getState(this.#editor.state)?.find(undefined, undefined, (spec) => spec['id'] === id)[0]?.from;
  }

  #change(change: PlaceholderChange): void {
    this.#editor.view.dispatch(this.#editor.state.tr.setMeta(placeholders, change).setMeta('addToHistory', false));
  }
}

function previewOf(url: string): HTMLElement {
  const preview = document.createElement('span');
  const image = document.createElement('img');

  preview.className = 'upload';
  image.src = url;
  image.alt = '';
  preview.append(image);

  return preview;
}

function imagesOf(data: DataTransfer | null): readonly File[] {
  return [...(data?.files ?? [])].filter((file) => file.type.startsWith('image/'));
}

// Office programs give a picture of a copied text beside the text itself: then the text counts.
function pastedImages(data: DataTransfer | null): readonly File[] {
  return (data?.getData('text/plain') ?? '').trim() === '' ? imagesOf(data) : [];
}
