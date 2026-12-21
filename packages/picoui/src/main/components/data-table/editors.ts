import type {
  BuiltInColumnEditor,
  ColumnEditor,
  DateColumnEditorSettings,
  SelectColumnEditorSettings,
  TextColumnEditorSettings,
} from '../../api/elements/data-table/data-table.js';

export type { BuiltInEditorSpec };
export { builtInEditorOf, dateColumnEditor, selectColumnEditor, textColumnEditor };

// An editor of the library, as the edit form renders it (`view/edit-form.tsx`). The app only sees the opaque
// `BuiltInColumnEditor`.
type BuiltInEditorSpec =
  | { kind: 'text'; settings: TextColumnEditorSettings }
  | { kind: 'select'; settings: SelectColumnEditorSettings }
  | { kind: 'date'; settings: DateColumnEditorSettings };

function builtIn(spec: BuiltInEditorSpec): BuiltInColumnEditor {
  return spec as unknown as BuiltInColumnEditor;
}

// The library's editor behind a field's editor; `undefined` for an app's own (a function).
function builtInEditorOf<Row>(editor: ColumnEditor<Row>): BuiltInEditorSpec | undefined {
  return typeof editor === 'function' ? undefined : editor as unknown as BuiltInEditorSpec;
}

/** A text field; its text is not trimmed (that is up to `saveRow`). */
function textColumnEditor(settings: TextColumnEditorSettings = {}): BuiltInColumnEditor {
  return builtIn({ kind: 'text', settings });
}

/** A select that always has a value. */
function selectColumnEditor(settings: SelectColumnEditorSettings): BuiltInColumnEditor {
  return builtIn({ kind: 'select', settings });
}

/** A date field: its value is `yyyy-mm-dd`, `''` when cleared. */
function dateColumnEditor(settings: DateColumnEditorSettings = {}): BuiltInColumnEditor {
  return builtIn({ kind: 'date', settings });
}
