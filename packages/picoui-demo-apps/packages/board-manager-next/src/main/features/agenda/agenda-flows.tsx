import type { RecordOf } from 'app-kit';
import { useChanges, useOpenForm, useRecordFlows, useTexts } from 'app-kit/react';

import { useDialogs, useToasts } from 'picoui/react';

import { minutesFields, recordMinutes, saveSections } from '../../domain/actions.js';
import { agendaItem, type meeting } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import type { AgendaPart, NumberedItem } from './agenda.js';
import { numbered } from './agenda.js';
import type { SectionDraft } from './section-table.js';
import { SectionTable } from './section-table.js';

export { useAgendaFlows };

type Item = RecordOf<typeof agendaItem>;

type AgendaFlows = {
  addItem: () => Promise<void>;
  editItem: (item: Item) => Promise<void>;
  recordMinutes: (row: NumberedItem) => Promise<void>;
  manageSections: () => Promise<void>;
};

/** What the user does with a meeting's agenda, each with its dialog and its toast. */
function useAgendaFlows(current: RecordOf<typeof meeting>, agenda: readonly AgendaPart[]): AgendaFlows {
  const t = useText();
  const texts = useTexts();
  const flows = useRecordFlows();
  const openForm = useOpenForm();
  const changes = useChanges();
  const dialogs = useDialogs();
  const toasts = useToasts();
  const sections = agenda.filter((part) => part.title !== undefined);

  // The meeting is this one's, so no field; the section only where there are some.
  const itemForm = {
    fixed: { meeting: current.id },
    layout: ['title', ...(sections.length === 0 ? [] : ['section']), 'presenter', 'duration', 'description'],
  };

  return {
    addItem: async () => {
      await flows.create(agendaItem, itemForm);
    },

    editItem: async (item) => {
      await flows.edit(agendaItem, item, itemForm);
    },

    // Extra wide, and as large as the window on demand: room for long minutes.
    recordMinutes: async ({ number, item }) => {
      const saved = await openForm(minutesFields, {
        title: numbered(number, item.title),
        subtitle: t('ownAgendaMinutes'),
        width: 'extraWide',
        maximizable: true,
        labels: agendaItem.name,
        initial: {
          ...(item.minutes === undefined ? {} : { minutes: item.minutes }),
          ...(item.decision === undefined ? {} : { decision: item.decision }),
        },
        submit: (values) => changes.run(recordMinutes, [item.id], values),
      });

      if (saved !== undefined) {
        toasts.success(t('ownAgendaMinutesSaved'));
      }
    },

    // Everything in the drawer changes a draft: "Apply" saves it at once, "Cancel" drops it.
    manageSections: async () => {
      let draft: SectionDraft = sections.map(({ key, title = '' }) => ({ key, id: key, title }));

      const drawer = dialogs.form({
        surface: 'drawer',
        title: t('ownSections'),
        content: (
          <SectionTable
            initial={draft}
            onChange={(next) => {
              draft = next;
            }}
          />
        ),
        buttons: { confirm: texts.kit('apply') },
      });

      for await (const attempt of drawer) {
        try {
          await changes.run(saveSections, [current.id], {
            sections: draft.map(({ id, title }) => (id === undefined ? { title } : { id, title })),
          });
          attempt.accept();
        } catch (error) {
          console.error(error);
          attempt.reject(texts.kit('failed'));
        }
      }

      if (!(await drawer).canceled) {
        toasts.success(t('ownSectionsSaved'));
      }
    },
  };
}
