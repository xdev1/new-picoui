import type { ComponentType, ReactNode } from 'react';
import { useMemo } from 'react';

import { moduleOf } from '../../app/modules.js';
import { gridOf } from '../../record/placed-fields.js';
import { relationsTo } from '../../shared/model.js';
import type { AnyRecord, ViewKit } from '../../shared/view-kit.js';
import { useRouter } from '../app/use-router.js';
import { useBackend } from '../data/queries.js';
import { showForm } from '../form/open-form.js';
import { useKitFlows } from '../record/flows.js';
import { RecordFields } from '../record/record-fields.js';
import { showValue } from '../record/value-view.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { AppIconView } from './app-icon.js';
import { useKit } from './context.js';

export { useViewKit };

/** What the models of the views need of the app, in React. */
function useViewKit(): ViewKit<ReactNode> {
  const { data, cache } = useBackend();
  const { app, files, savedFilters } = useKit();
  const texts = useKitTexts();
  const router = useRouter();
  const flows = useKitFlows();

  return useMemo(
    () => ({
      data,
      cache,
      texts,
      router,
      flows,
      savedFilters,
      moduleOf: (entity) => {
        const [key, module] = moduleOf(app, entity) ?? [];

        return key === undefined || module === undefined ? undefined : {
          key,
          icon: module.icon === undefined ? undefined : <AppIconView icon={module.icon} />,
          list: module.list,
          page: module.page,
        };
      },
      relationsTo: (entity) => (app === undefined ? [] : relationsTo(app.domain, entity)),
      show: showValue,
      showFields: (fields) => <RecordFields grid={gridOf(fields)} />,
      showForm,
      urlOf: (file) => files?.url(file),
      showRecord: (component, record) => {
        const Component = component as ComponentType<{ readonly record: AnyRecord }>;

        return <Component record={record} />;
      },
    }),
    [app, cache, data, files, flows, router, savedFilters, texts],
  );
}
