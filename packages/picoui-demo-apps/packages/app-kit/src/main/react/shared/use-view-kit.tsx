import type { ComponentType, ReactNode } from 'react';
import { useMemo } from 'react';

import { moduleOf } from '../../app/modules.js';
import { relationsTo } from '../../shared/model.js';
import type { AnyRecord, ViewKit } from '../../shared/view-kit.js';
import { useRouter } from '../app/use-router.js';
import { useBackend } from '../data/queries.js';
import { useRecordFlows } from '../record/flows.js';
import { RecordFields } from '../record/record-fields.js';
import { showValue } from '../record/value-view.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { AppIconView } from './app-icon.js';
import { useKit } from './context.js';

export { useViewKit };

/** What the models of the views need of the app, in React. */
function useViewKit(): ViewKit<ReactNode> {
  const { data, cache } = useBackend();
  const { app, savedFilters } = useKit();
  const texts = useKitTexts();
  const router = useRouter();
  const flows = useRecordFlows();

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
        };
      },
      relationsTo: (entity) => (app === undefined ? [] : relationsTo(app.domain, entity)),
      show: showValue,
      showFields: (fields) => <RecordFields fields={fields} />,
      showRecord: (component, record) => {
        const Component = component as ComponentType<{ readonly record: AnyRecord }>;

        return <Component record={record} />;
      },
    }),
    [app, cache, data, flows, router, savedFilters, texts],
  );
}
