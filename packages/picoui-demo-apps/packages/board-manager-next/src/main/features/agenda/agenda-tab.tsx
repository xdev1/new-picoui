import type { RecordTabProps } from 'app-kit';
import { EntityTable } from 'app-kit';
import type { ReactElement } from 'react';
import { TbList, TbNotes } from 'react-icons/tb';

import { useDialogs } from 'picoui/react';

import type { meeting } from '../../domain/entities.js';
import { agendaItem } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { AgendaDetail, hasDetail } from './agenda-detail.js';
import { AgendaItemForm } from './agenda-item-form.js';
import { AgendaMinutesForm } from './agenda-minutes-form.js';
import { AgendaSections } from './agenda-sections.js';

export { AgendaTab };

/** A meeting's agenda: its items in their order, in its sections. */
function AgendaTab({ record }: RecordTabProps<typeof meeting>): ReactElement {
  const t = useText();
  const dialogs = useDialogs();
  const hasSections = record.sections > 0;

  return (
    <EntityTable
      entity={agendaItem}
      title={t('agenda')}
      subtitle={t('meetingAgendaSubtitle')}
      where={{ meeting: record.id }}
      columns={{
        title: t('title'),
        presenter: t('presenter'),
        duration: t('duration'),
        recorded: t('minutes'),
      }}
      numbered
      group={{ by: 'section', sum: 'duration' }}
      detail={(each) => hasDetail(each) && <AgendaDetail item={each} />}
      actions={[{
        label: t('sections'),
        icon: <TbList />,
        onClick: () =>
          dialogs.info({
            title: t('sections'),
            icon: false,
            surface: 'drawer',
            width: 'medium',
            content: <AgendaSections meeting={record.id} />,
            buttons: { ok: t('close') },
          }),
      }]}
      rowActions={[{
        label: t('minutes'),
        icon: <TbNotes />,
        onClick: ({ id, title }) =>
          dialogs.form({
            title: t('minutes'),
            subtitle: title,
            width: 'extraWide',
            maximizable: true,
            content: <AgendaMinutesForm id={id} />,
            buttons: { confirm: t('save') },
          }),
      }]}
      onNew={() =>
        dialogs.form({
          title: t('newAgendaItem'),
          width: 'medium',
          content: <AgendaItemForm meeting={record.id} hasSections={hasSections} />,
          buttons: { confirm: t('save') },
        })}
      onEdit={({ id }) =>
        dialogs.form({
          title: t('editAgendaItem'),
          width: 'medium',
          content: <AgendaItemForm id={id} hasSections={hasSections} />,
          buttons: { confirm: t('save') },
        })}
      removable
    />
  );
}
