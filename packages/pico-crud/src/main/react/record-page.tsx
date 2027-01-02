import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useBlocker } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useState } from 'react';

import type { FormValidation } from 'picoui/react';
import { Alert, Button, PageHeader, Stack, StatusView, Tab, TabPanel, Tabs, Tooltip } from 'picoui/react';

import type { AnyResource, RecordId, ResourceRecord } from '../api.js';
import { recordQuery } from '../core/data.js';
import { useTexts } from '../texts/use-texts.js';
import { canRemove, canUpdate, useActions } from './actions.js';
import type { Open } from './context.js';
import { FieldsContext } from './context.js';
import { FormContent } from './field.js';
import { RecordForm, useDiscardQuestion } from './form.js';
import { ResourceTable } from './table.js';

export { RecordPage };

type RecordPageProps = {
  resource: AnyResource;
  /** The resources whose records show as tabs. */
  related: readonly AnyResource[];
  id: string;
  open: Open;
  onRemoved: () => void;
  onClose: () => void;
};

/** A record's page: its fields, shown and edited in place, and its related records. */
function RecordPage({ resource, related, id, open, onRemoved, onClose }: RecordPageProps): ReactNode {
  const client = useQueryClient();
  const { data: record, isError, isPending } = useQuery(recordQuery(resource, id));
  const [editing, setEditing] = useState(false);
  const actions = useActions(resource);

  if (isPending) {
    return null;
  }

  if (isError) {
    return <StatusView kind="error" />;
  }

  if (record === null) {
    return <StatusView kind="not-found" />;
  }

  if (editing) {
    return (
      <RecordForm resource={resource} record={record} onSaved={() => setEditing(false)}>
        {(form, fields) => (
          <EditPage
            title={resource.title(record)}
            form={form}
            fields={fields}
            onDone={() => setEditing(false)}
          />
        )}
      </RecordForm>
    );
  }

  const remove = () =>
    void actions.remove([record], () => {
      onRemoved();
      client.removeQueries(recordQuery(resource, id));
    });

  return (
    <Stack>
      <PageHeader
        heading={resource.title(record)}
        actions={
          <>
            {Object.entries(resource.actions)
              .filter(([, action]) => action.visible?.(record) ?? true)
              .map(([key, action]) => (
                <Button
                  key={key}
                  type="button"
                  danger={action.danger === true}
                  onClick={() => void actions.run(action, [record])}
                >
                  {action.label}
                </Button>
              ))}
            <RecordButtons resource={resource} record={record} onEdit={() => setEditing(true)} onRemove={remove} />
            <CloseButton onClose={onClose} />
          </>
        }
      />
      <FieldsContext value={{ resource, open, mode: 'view', record }}>
        <FormContent resource={resource} />
      </FieldsContext>
      <Related key={id} resource={resource} related={related} id={record.id} open={open} />
    </Stack>
  );
}

// Tabler's `x` (MIT).
const closeIcon = `url("data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' `
      + `stroke-linecap='round'><path d='M18 6L6 18M6 6l12 12'/></svg>`,
  )
}")`;

type CloseButtonProps = { onClose: () => void };

function CloseButton({ onClose }: CloseButtonProps): ReactNode {
  const { text } = useTexts();

  return (
    <Tooltip text={text('close', null)}>
      <Button type="button" variant="subtle" aria-label={text('close', null)} onClick={onClose}>
        <span
          aria-hidden
          style={{
            display: 'block',
            width: '1.25em',
            height: '1.25em',
            background: 'currentColor',
            mask: `${closeIcon} center / contain no-repeat`,
          }}
        />
      </Button>
    </Tooltip>
  );
}

type RecordButtonsProps = {
  resource: AnyResource;
  record: ResourceRecord;
  onEdit: () => void;
  onRemove: () => void;
};

function RecordButtons({ resource, record, onEdit, onRemove }: RecordButtonsProps): ReactNode {
  const { text } = useTexts();

  return (
    <>
      {canRemove(resource, record) && <Button type="button" danger onClick={onRemove}>{text('delete', null)}</Button>}
      {canUpdate(resource, record) && (
        <Button type="button" variant="primary" onClick={onEdit}>{text('edit', null)}</Button>
      )}
    </>
  );
}

type EditPageProps = { title: string; form: FormValidation; fields: ReactNode; onDone: () => void };

function EditPage({ title, form, fields, onDone }: EditPageProps): ReactNode {
  const { text } = useTexts();
  const askDiscard = useDiscardQuestion();

  // The page is not left with changes in it, unless the user says so.
  useBlocker({
    shouldBlockFn: async () => form.isDirty() && !await askDiscard(),
    enableBeforeUnload: () => form.isDirty(),
  });

  const cancel = async () => {
    if (!form.isDirty() || await askDiscard()) {
      onDone();
    }
  };

  return (
    <form {...form.props}>
      <Stack>
        <PageHeader
          heading={title}
          actions={
            <>
              <Button type="button" disabled={form.submitting} onClick={() => void cancel()}>
                {text('cancel', null)}
              </Button>
              <Button variant="primary" aria-disabled={form.submitting}>{text('save', null)}</Button>
            </>
          }
        />
        {form.formError !== '' && <Alert tone="danger">{form.formError}</Alert>}
        {fields}
      </Stack>
    </form>
  );
}

type RelatedProps = { resource: AnyResource; related: readonly AnyResource[]; id: RecordId; open: Open };

// The records of the related resources that point to this one, a tab each.
function Related({ resource, related, id, open }: RelatedProps): ReactNode {
  const tabs = related.map((target) => {
    const field = target.fields.find(({ reference }) => reference?.name === resource.name);

    if (field === undefined) {
      throw new Error(`pico-crud: "${target.name}" has no field with a reference to "${resource.name}".`);
    }

    return { target, key: field.key };
  });
  const [chosen, setChosen] = useState(tabs[0]?.target.name);

  if (tabs.length === 0) {
    return null;
  }

  return (
    <Tabs value={chosen ?? ''} onChange={setChosen}>
      {tabs.map(({ target }) => <Tab key={`tab:${target.name}`} value={target.name}>{target.label}</Tab>)}
      {tabs.map(({ target, key }) => (
        <TabPanel key={`panel:${target.name}`} value={target.name}>
          {target.name === chosen && <ResourceTable resource={target} open={open} fixed={{ [key]: id }} />}
        </TabPanel>
      ))}
    </Tabs>
  );
}
