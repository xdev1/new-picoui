import { createContext, useContext } from 'react';

import type { FieldBinding } from 'picoui/react';

import type { AnyResource, RecordId, ResourceRecord } from '../api.js';

export type { FieldsState, Open };
export { FieldsContext, useFields };

/** Leads to a record's page. */
type Open = (resource: AnyResource, id: RecordId) => void;

/** What the fields of a record's page or form show. */
type FieldsState =
  & { readonly resource: AnyResource; readonly open: Open | undefined }
  & (
    | { readonly mode: 'view'; readonly record: ResourceRecord }
    | {
      readonly mode: 'edit';
      readonly bindings: Readonly<Record<string, FieldBinding<unknown>>>;
      /** The fields that are given and not asked for. */
      readonly fixed: Readonly<Record<string, unknown>>;
    }
  );

const FieldsContext = createContext<FieldsState | null>(null);

function useFields(): FieldsState {
  const state = useContext(FieldsContext);

  if (state === null) {
    throw new Error('pico-crud: a field is placed by the `form` of its resource.');
  }

  return state;
}
