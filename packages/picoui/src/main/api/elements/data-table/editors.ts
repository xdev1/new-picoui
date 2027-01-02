import type { FieldOption } from '../../common/field-option.js';

export type { DateColumnEditorSettings, EditorProps, SelectColumnEditorSettings, TextColumnEditorSettings };

type EditorProps<Row> = {
  row: Row;
  draft: Row;
  columnKey: keyof Row & string;
  value: unknown;
  change: (patch: Partial<Row>) => void;
  labelledBy: string;
};

type TextColumnEditorSettings = {
  placeholder?: string;
  /** Saving needs a text: without one the field says so, and nothing is saved. */
  required?: boolean;
};

type SelectColumnEditorSettings = { options: readonly (string | FieldOption)[] };

type DateColumnEditorSettings = {
  placeholder?: string;
  /** Saving needs a date: without one the field says so, and nothing is saved. */
  required?: boolean;
};
