import type { AppAdministrationHost, AppGroup } from 'app-api';
import { useMemo } from 'react';

import {
  Button,
  DataTable,
  FormLayout,
  FormSection,
  localPage,
  singleRowAction,
  useDataTableController,
  useDialogs,
  useToasts,
} from 'picoui/react';

import type { StorageSettings } from '../../infra/http/index.js';
import { createStorageRepository } from '../../infra/http/index.js';
import { iconImages } from '../../shared/ui/icons.js';
import { namesOf } from './access.js';
import { StorageForm } from './storage-form.js';

export { StoragesSection };

type StoragesSectionProps = {
  host: AppAdministrationHost;
};

type StorageRow = StorageSettings & {
  readonly editors: string;
  readonly viewers: string;
};

/** The storages, and who may view or edit what is in them. */
function StoragesSection({ host }: StoragesSectionProps) {
  const storages = useMemo(() => createStorageRepository(host.fetch), [host]);
  const dialogs = useDialogs();
  const toasts = useToasts();

  const controller = useDataTableController<StorageRow>({
    source: async (query, signal) => {
      const [list, groups] = await Promise.all([storages.list(signal), host.loadGroups()]);

      const rows = list.map((storage) => ({
        ...storage,
        editors: namesOf(storage.access, 'edit', groups),
        viewers: namesOf(storage.access, 'view', groups),
      }));

      return localPage(rows, query, { search: ['name', 'editors', 'viewers'] });
    },
    columns: [
      { key: 'name', width: 1.5, sortable: true },
      { key: 'editors', header: 'May edit', width: 1.5, render: ({ editors }) => editors || 'Nobody' },
      { key: 'viewers', header: 'May view', width: 1.5, render: ({ viewers }) => viewers || 'Nobody else' },
    ],
    actions: [
      singleRowAction('edit', (storage: StorageRow) => edit(storage), {
        icon: iconImages.rename,
        tip: 'Edit',
        default: true,
      }),
    ],
    empty: 'No storages yet. Without one, there is no place for files.',
  });

  const edit = async (storage?: StorageSettings) => {
    let groups: readonly AppGroup[];

    try {
      groups = await host.loadGroups();
    } catch {
      toasts.error('The groups could not be loaded. Please try again.');
      return;
    }

    let hasChanges = false;
    const endGuard = host.guardLeave(() => hasChanges);

    const answer = await dialogs.form({
      surface: 'drawer',
      title: storage === undefined ? 'New storage' : storage.name,
      content: (
        <StorageForm
          storage={storage}
          groups={groups}
          onChange={(isChanged) => {
            hasChanges = isChanged;
          }}
          save={(changes) => storages.save(storage?.id, changes)}
        />
      ),
      buttons: { confirm: storage === undefined ? 'Create' : 'Save' },
    });

    endGuard();

    if (!answer.canceled) {
      controller.reload();
    }
  };

  return (
    <FormLayout>
      <FormSection
        heading="Storages"
        actions={<Button type="button" size="small" onClick={() => edit()}>New storage</Button>}
      >
        <DataTable controller={controller} footer="auto" />
      </FormSection>
    </FormLayout>
  );
}
