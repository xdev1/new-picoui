import type { DialogsController } from 'picoui';
import { TextFieldElement } from 'picoui';
import { createRegistry } from 'picoui/internal';

import { messageOf } from './downloads.js';
import type { Localizer } from './texts/localizer.js';

export { askToDelete, renameByDialog };

const textFieldTag = createRegistry('upload-manager-text-field', () => class extends TextFieldElement {});

/**
 * Asks for a file's new name; the dialog stays open until `rename` did it, a refusal is its note. Gives the new name,
 * `undefined` when nothing changed.
 */
async function renameByDialog(
  dialogs: DialogsController,
  { name, rename, text }: { name: string; rename: (newName: string) => Promise<void>; text: Localizer },
): Promise<string | undefined> {
  const field = nameField(name, text('renameName', null));

  const form = dialogs.form({
    title: text('renameTitle', null),
    content: field,
    buttons: { confirm: text('rename', null) },
  });

  let renamed: string | undefined;

  for await (const attempt of form) {
    const newName = field.value.trim();

    if (newName === '') {
      attempt.reject(text('renameEmpty', null));

      continue;
    }

    try {
      if (newName !== name) {
        await rename(newName);
        renamed = newName;
      }

      attempt.accept();
    } catch (error) {
      attempt.reject(messageOf(error));
    }
  }

  return renamed;
}

/** The question before files are deleted; gives whether the user wants it. */
async function askToDelete(
  dialogs: Pick<DialogsController, 'confirm'>,
  names: readonly string[],
  text: Localizer,
): Promise<boolean> {
  const count = names.length;

  const answer = await dialogs.confirm({
    critical: true,
    title: text('deleteTitle', { count }),
    content: count === 1
      ? text('deleteQuestion', { name: names[0]! })
      : fileList(text('deleteQuestionMany', { count }), names),
    buttons: { confirm: text('delete', null) },
  });

  return !answer.canceled;
}

// With the focus once the dialog opens, the name selected without its extension.
function nameField(name: string, label: string): TextFieldElement {
  const field = document.createElement(textFieldTag()) as TextFieldElement;
  const dot = name.lastIndexOf('.');

  field.name = 'name';
  field.label = label;
  field.value = name;
  field.setAttribute('autofocus', '');

  // After the dialog focused it, which selects the whole text.
  field.addEventListener(
    'focus',
    () => requestAnimationFrame(() => field.setSelectionRange(0, dot > 0 ? dot : name.length)),
    { once: true },
  );

  return field;
}

function fileList(question: string, names: readonly string[]): HTMLElement {
  const root = document.createElement('div');
  const paragraph = document.createElement('p');
  const list = document.createElement('ul');

  paragraph.textContent = question;

  list.append(...names.map((name) => {
    const item = document.createElement('li');

    item.textContent = name;

    return item;
  }));

  root.append(paragraph, list);

  return root;
}
