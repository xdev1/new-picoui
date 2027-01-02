import { useQueryClient } from '@tanstack/react-query';

import { useDialogs, useToasts } from 'picoui/react';

import type { AnyResource, ResourceAction, ResourceRecord } from '../api.js';
import { dataChanged } from '../core/data.js';
import { useTexts } from '../texts/use-texts.js';

export { canRemove, canUpdate, useActions };

const canUpdate = (resource: AnyResource, record: ResourceRecord): boolean =>
  resource.data.update !== undefined && (resource.can.update?.(record) ?? true);

const canRemove = (resource: AnyResource, record: ResourceRecord): boolean =>
  resource.data.remove !== undefined && (resource.can.remove?.(record) ?? true);

/** Runs a resource's actions and deletes its records: with their questions, and the data loaded again. */
function useActions(resource: AnyResource) {
  const client = useQueryClient();
  const dialogs = useDialogs();
  const toasts = useToasts();
  const { text } = useTexts();

  const attempt = async (work: () => Promise<unknown>): Promise<boolean> => {
    try {
      await work();

      return true;
    } catch (error) {
      console.error(error);
      toasts.error(text('failed', null));

      return false;
    } finally {
      dataChanged(client);
    }
  };

  const ask = async (title: string, confirm: string, danger: boolean, content = ''): Promise<boolean> => {
    const answer = await dialogs.confirm({
      title,
      content,
      critical: danger,
      buttons: { confirm, cancel: text('cancel', null) },
    });

    return !answer.canceled;
  };

  return {
    run: async (action: ResourceAction<ResourceRecord>, records: readonly ResourceRecord[]): Promise<void> => {
      const targets = records.filter((record) => action.visible?.(record) ?? true);

      if (targets.length === 0) {
        return;
      }

      if (action.confirm === undefined || await ask(action.confirm, action.label, action.danger === true)) {
        await attempt(() => action.run(targets));
      }
    },

    /** Whether they are deleted now. `onRemoved` runs before the data is loaded again. */
    remove: async (records: readonly ResourceRecord[], onRemoved?: () => void): Promise<boolean> => {
      const targets = records.filter((record) => canRemove(resource, record));
      const [first] = targets;

      if (first === undefined) {
        return false;
      }

      const title = targets.length === 1
        ? text('deleteOne', { title: resource.title(first) })
        : text('deleteSelected', null);

      if (!await ask(title, text('delete', null), true, text('deleteNote', null))) {
        return false;
      }

      return attempt(async () => {
        await resource.data.remove?.(targets.map(({ id }) => id));
        toasts.success(text('deleted', null));
        onRemoved?.();
      });
    },
  };
}
