import { useCallback, useEffect, useMemo, useState } from 'react';

import { Button, ComboField, FormActions, FormLayout, FormSection, StatusView, useToasts } from 'picoui/react';

import { useUnsavedChanges } from '../frame/unsaved-changes.js';
import type { AdministrationHost } from '../host.js';
import type { Access } from './directory-client.js';
import { createDirectoryClient, messageOf } from './directory-client.js';

export { AppAccessForm };

type AppAccessFormProps = {
  appId: string;
  host: AdministrationHost;
};

/** Who may open an app. Saved by a button: on the way from one group to another it would be open to everybody. */
function AppAccessForm({ appId, host }: AppAccessFormProps) {
  const client = useMemo(() => createDirectoryClient(host), [host]);
  const toasts = useToasts();
  const [access, setAccess] = useState<Access | 'failed'>();
  const [savedGroupIds, setSavedGroupIds] = useState<readonly string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const hasChanges = typeof access === 'object'
    && access.groupIds.toSorted().join() !== savedGroupIds.toSorted().join();

  const load = useCallback(async () => {
    const loaded = await client.loadAccess(appId).catch(() => 'failed' as const);

    setAccess(loaded);
    setSavedGroupIds(loaded === 'failed' ? [] : loaded.groupIds);
  }, [client, appId]);

  useEffect(() => void load(), [load]);
  useUnsavedChanges(hasChanges);

  if (access === undefined) {
    return null;
  }

  if (access === 'failed') {
    return <StatusView kind="error" actionLabel="Try again" onAction={load} />;
  }

  const save = async () => {
    setIsSaving(true);

    try {
      await client.saveAccess(appId, access.groupIds);
      setSavedGroupIds(access.groupIds);
      toasts.success('Saved');
    } catch (error) {
      toasts.error(messageOf(error));
    }

    setIsSaving(false);
  };

  return (
    <FormLayout labels="aside">
      <FormSection heading="Access">
        <ComboField
          label="Only for"
          placeholder="Everybody"
          description="Only their members may open the app, administrators too; without a group, everybody"
          options={access.groups.map(({ id, name }) => ({ value: id, label: name }))}
          values={access.groupIds}
          onChange={(groupIds) => setAccess({ ...access, groupIds })}
          multiple
        />
        <FormActions>
          <Button type="button" variant="primary" disabled={isSaving} onClick={save}>Save</Button>
        </FormActions>
      </FormSection>
    </FormLayout>
  );
}
