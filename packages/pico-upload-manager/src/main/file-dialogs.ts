import type { DialogsController } from 'picoui';

import { messageOf } from './downloads.js';
import type { Localizer } from './texts/localizer.js';

export { askToDelete, renameByDialog };

/**
 * Asks for a file's new name, the old one selected without its extension; the dialog stays open until `rename` did
 * it, a refusal is its note. Gives the new name, `undefined` when nothing changed.
 */
async function renameByDialog(
  dialogs: Pick<DialogsController, 'prompt'>,
  { name, rename, text }: { name: string; rename: (newName: string) => Promise<void>; text: Localizer },
): Promise<string | undefined> {
  const dot = name.lastIndexOf('.');

  const answer = await dialogs.prompt({
    title: text('renameTitle', null),
    label: text('renameName', null),
    value: name,
    selection: [0, dot > 0 ? dot : name.length],
    buttons: { confirm: text('rename', null) },
    process: async (attempt) => {
      const newName = attempt.value.trim();

      if (newName === '') {
        attempt.reject(text('renameEmpty', null));

        return undefined;
      }

      if (newName === name) {
        return undefined;
      }

      await rename(newName);

      return newName;
    },
    errorText: messageOf,
  });

  return answer.canceled ? undefined : answer.result;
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
