import type { ComponentType, ReactNode } from 'react';
import { useContext, useMemo } from 'react';

import { FileUpload, useDialogs, useToasts } from 'picoui/react';

import { moduleOf } from '../../app/modules.js';
import type { FlowOptionsOf, KitFlows, RecordFlowsOf } from '../../record/flows.js';
import { createRecordFlows } from '../../record/flows.js';
import type { FormContentProps } from '../api/index.js';
import { RouterContext } from '../app/use-router.js';
import { useChanges } from '../data/queries.js';
import { useFormDialog } from '../form/open-form.js';
import { RecordList } from '../list/entity-list.js';
import { useKit } from '../shared/context.js';
import { useKitTexts } from '../texts/use-kit-texts.js';

export type { FlowOptions, RecordFlows };
export { useKitFlows, useRecordFlows };

type Content = ComponentType<FormContentProps<never>>;

/** What a form's flow says besides the entity's own: values set and not shown, start values, its fields, its title. */
type FlowOptions = FlowOptionsOf<ReactNode, Content>;

/** The flows of records, with their dialogs, toasts and refreshes; each resolves whether it was done. */
type RecordFlows = RecordFlowsOf<ReactNode, Content>;

const useRecordFlows = (): RecordFlows => useKitFlows();

/** The same, for the kit's own views. */
function useKitFlows(): KitFlows<ReactNode> {
  const dialogs = useDialogs();
  const toasts = useToasts();
  const texts = useKitTexts();
  const openForm = useFormDialog();
  const changes = useChanges();
  const { app, files } = useKit();
  const router = useContext(RouterContext);

  return useMemo(
    () =>
      createRecordFlows<ReactNode>({
        texts,
        changes,
        files,
        dialogs,
        toasts,
        openForm,
        formOf: (entity) => moduleOf(app, entity)?.[1].form,
        showUpload: (view) => <FileUpload multiple previews required {...view} />,
        // A dialog's content is rendered outside the AppRouter.
        showList: (list) => (
          <RouterContext value={router}>
            <div className="app-kit__drawer">
              <RecordList {...list} />
            </div>
          </RouterContext>
        ),
      }),
    [app, changes, dialogs, files, openForm, router, texts, toasts],
  );
}
