import type { ReactNode } from 'react';

export type { RecordField, RecordPageProps, RecordTab };

/** A label and its value on a record's overview; an empty string shows as "–". */
type RecordField = readonly [label: string, value: ReactNode];

/** A tab of a record's page after its "Overview", e.g. a table of what belongs to it. */
type RecordTab<R> = { key: string; label: string; icon?: ReactNode; render: (record: R) => ReactNode };

/** The props of `RecordPage`. */
type RecordPageProps<R> = {
  /** `undefined` while it loads the first time, or when there is no such record. */
  record: R | undefined;
  /** `true` while the record loads: the page shows nothing. */
  isPending: boolean;
  /** What shows when there is no such record. */
  notFound: ReactNode;
  title: (record: R) => string;
  /** Below the title, muted: a text, or the app's own content (e.g. with a link). */
  subtitle?: (record: R) => ReactNode;
  badges?: (record: R) => ReactNode;
  actions?: (record: R) => ReactNode;
  /** The overview's labels and values. */
  fields: (record: R) => readonly RecordField[];
  /** The overview's "Edit". */
  onEdit: (record: R) => unknown;
  /** The overview's "Delete" (the app's flow, and where to go then). */
  onDelete: (record: R) => unknown;
  /** The record's own tabs after "Overview", mounted only while shown. */
  tabs?: readonly RecordTab<R>[];
};
