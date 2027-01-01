import type { AppHost } from 'app-api';
import type { ReactElement } from 'react';
import { createElement } from 'react';

import type { FormDialogData } from 'picoui/react';
import { useDialogs, useToasts } from 'picoui/react';

import { messageOf } from './directory-client.js';
import { WatchedForm } from './watched-form.js';

export { useChanges };

type Edit = {
  readonly title: string;
  /** The form's fields, with what they need of the server. */
  readonly loadFields: () => Promise<ReactElement>;
  /** The text of the button. */
  readonly confirm: string;
  readonly save: (data: FormDialogData) => Promise<void>;
};

type Removal = {
  readonly title: string;
  readonly text: string;
  readonly remove: () => Promise<void>;
};

/** How the pages change something; `onChanged` is called after each change that was made. */
function useChanges(host: AppHost, onChanged: () => void) {
  const dialogs = useDialogs();
  const toasts = useToasts();

  const run = async (change: () => Promise<void>): Promise<void> => {
    try {
      await change();
    } catch (error) {
      toasts.error(messageOf(error));
    }

    onChanged();
  };

  return {
    /** At once. */
    run,

    /** By a form, which stays open with a message when it was not saved; what is typed is given up only after a question. */
    edit: async ({ title, loadFields, confirm, save }: Edit): Promise<void> => {
      let fields: ReactElement;

      try {
        fields = await loadFields();
      } catch (error) {
        toasts.error(messageOf(error));
        return;
      }

      // Once the form is there.
      let hasChanges = () => false;

      const dialog = dialogs.formAttempts({
        surface: 'drawer',
        title,
        content: createElement(
          WatchedForm,
          {
            onReady: (isChanged) => {
              hasChanges = isChanged;
            },
          },
          fields,
        ),
        buttons: { confirm },
        guardClose: true,
      });

      const endGuard = host.guardLeave(() => hasChanges());

      for await (const attempt of dialog) {
        if (attempt.kind === 'close') {
          if (!hasChanges() || await attempt.askDiscard()) {
            attempt.accept();
          } else {
            attempt.reject();
          }

          continue;
        }

        try {
          await save(attempt.data);
          attempt.accept();
        } catch (error) {
          attempt.reject(messageOf(error));
        }
      }

      endGuard();

      if (!(await dialog).canceled) {
        onChanged();
      }
    },

    /** Once the user confirmed it. */
    remove: async ({ title, text, remove }: Removal): Promise<void> => {
      const answer = await dialogs.confirm({
        critical: true,
        title,
        content: text,
        buttons: { confirm: 'Delete' },
      });

      if (!answer.canceled) {
        await run(remove);
      }
    },
  };
}
