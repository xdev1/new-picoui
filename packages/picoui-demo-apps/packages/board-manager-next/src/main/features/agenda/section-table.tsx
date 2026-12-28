import { iconImages, useTexts } from 'app-kit/react';
import type { ReactElement } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { RowMove, RowSource, TableAction, TableColumns } from 'picoui/react';
import {
  DataTable,
  generalAction,
  multiRowAction,
  singleRowAction,
  textColumnEditor,
  useDataTableController,
} from 'picoui/react';

import { useText } from '../../shared/texts/use-text.js';

export type { SectionDraft };
export { SectionTable };

/** The sections as they shall be, in their order; one without an `id` is new. */
type SectionDraft = readonly { readonly key: string; readonly id?: string; readonly title: string }[];

type SectionRow = { key: string; number: string; title: string };

type SectionTableProps = {
  initial: SectionDraft;
  /** Called with each change of the draft. */
  onChange: (draft: SectionDraft) => void;
};

/** The sections of an agenda in the drawer: added, renamed, deleted and dragged, all in a draft. */
function SectionTable({ initial, onChange }: SectionTableProps): ReactElement {
  const t = useText();
  const texts = useTexts();
  const [draft, setDraft] = useState(initial);
  const first = useRef(true);

  const source = useMemo((): RowSource<SectionRow> => {
    const rows = draft.map(({ key, title }, index) => ({ key, title, number: String(index + 1) }));

    return async () => ({ rows, total: rows.length });
  }, [draft]);

  const columns: TableColumns<SectionRow> = [
    { key: 'number', header: '#', width: '3rem', align: 'end' },
    { key: 'title', header: t('ownSectionsName'), edit: textColumnEditor() },
  ];

  const remove = (rows: readonly SectionRow[]) => {
    const keys = new Set(rows.map((row) => row.key));

    setDraft((current) => current.filter((section) => !keys.has(section.key)));
  };

  const actions: readonly TableAction<SectionRow>[] = [
    generalAction('new', () => table.addRow({ key: '', number: '', title: '' }), {
      label: t('ownSectionsAdd'),
      icon: iconImages.add,
      variant: 'primary',
    }),
    singleRowAction('edit', (row: SectionRow) => table.editRow(row), {
      icon: iconImages.edit,
      tip: texts.kit('edit'),
      default: true,
    }),
    singleRowAction('remove', (row: SectionRow) => remove([row]), {
      icon: iconImages.remove,
      tip: texts.kit('delete'),
    }),
    multiRowAction('remove-selected', remove, {
      label: texts.kit('delete'),
      icon: iconImages.remove,
      danger: true,
    }),
  ];

  // The trimmed name of the edit form; an empty one is refused, with this message in the form.
  const titleOf = (edited: SectionRow) => {
    const title = edited.title.trim();

    if (title === '') {
      throw new Error(t('ownSectionsNameEmpty'));
    }

    return title;
  };

  const saveRow = (row: SectionRow, edited: SectionRow): SectionRow => {
    const title = titleOf(edited);

    setDraft((current) => current.map((section) => (section.key === row.key ? { ...section, title } : section)));

    return { ...row, title };
  };

  const createRow = (created: SectionRow): SectionRow => {
    const section = { key: crypto.randomUUID(), title: titleOf(created) };

    setDraft((current) => [...current, section]);

    return { ...section, number: '' };
  };

  const reorder = ({ row, after, before }: RowMove<SectionRow>) => {
    setDraft((current) => {
      const moved = current.find((section) => section.key === row.key);
      const rest = current.filter((section) => section.key !== row.key);
      const index = after === undefined
        ? Math.max(0, rest.findIndex((section) => section.key === before?.key))
        : rest.findIndex((section) => section.key === after.key) + 1;

      return moved === undefined ? current : rest.toSpliced(index, 0, moved);
    });
  };

  const table = useDataTableController<SectionRow>({
    source,
    rowKey: 'key',
    columns,
    actions,
    saveRow,
    createRow,
    reorder,
    empty: t('ownSectionsNone'),
  });

  // The table has the new draft's source by now: it loads the rows with their new numbers.
  useEffect(() => {
    if (first.current) {
      first.current = false;

      return;
    }

    onChange(draft);
    table.reload();
  }, [draft, onChange, table]);

  return (
    <div className="board-manager-next__section-table">
      <DataTable
        controller={table}
        density="compact"
        layout="table"
        footer="auto"
        pageSize={100}
        pageSizeOptions={sectionPageSizes}
      />
    </div>
  );
}

const sectionPageSizes = [100] as const;
