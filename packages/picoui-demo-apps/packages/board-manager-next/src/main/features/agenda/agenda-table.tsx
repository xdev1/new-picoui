import { EntityTable, useRecord } from 'app-kit';
import type { ReactElement } from 'react';
import { TbList, TbNotes } from 'react-icons/tb';

import { useDialogs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { MeetingId } from '../../domain/ids.js';
import { texts } from '../../shared/texts.js';
import { AgendaDetail, hasDetail } from './agenda-detail.js';
import { AgendaItemForm } from './agenda-item-form.js';
import { AgendaMinutesForm } from './agenda-minutes-form.js';
import { AgendaSections } from './agenda-sections.js';

export { AgendaTable };

/** A meeting's agenda: its items in their order, in its sections. */
function AgendaTable({ meeting }: { meeting: MeetingId }): ReactElement {
  const dialogs = useDialogs();
  const hasSections = (useRecord(domain.entities.meeting, meeting).record?.sections ?? 0) > 0;

  return (
    <EntityTable
      entity={domain.entities.agendaItem}
      title={texts.agenda}
      subtitle={texts.agendaSubtitle}
      where={{ meeting }}
      columns={{
        title: texts.title,
        'presenter.name': texts.presenter,
        duration: texts.duration,
        recorded: texts.minutes,
      }}
      numbered
      group={{ by: 'section', show: 'title', sum: 'duration' }}
      detail={(item) => hasDetail(item) && <AgendaDetail item={item} />}
      actions={[{
        label: texts.sections,
        icon: <TbList />,
        onClick: () =>
          dialogs.info({
            title: texts.sections,
            icon: false,
            surface: 'drawer',
            width: 'medium',
            content: <AgendaSections meeting={meeting} />,
            buttons: { ok: texts.close },
          }),
      }]}
      rowActions={[{
        label: texts.minutes,
        icon: <TbNotes />,
        onClick: ({ id, title, can }) => {
          const minutes = {
            title: texts.minutes,
            width: 'extraWide',
            maximizable: true,
            content: <AgendaMinutesForm id={id} />,
          } as const;

          // Approved minutes are only read: outside a form dialog the form has the item's title itself.
          return can.update
            ? dialogs.form({ ...minutes, subtitle: title, buttons: { confirm: texts.save } })
            : dialogs.info({ ...minutes, icon: false, buttons: { ok: texts.close } });
        },
      }]}
      onNew={() =>
        dialogs.form({
          title: texts.newAgendaItem,
          width: 'medium',
          content: <AgendaItemForm meeting={meeting} hasSections={hasSections} />,
          buttons: { confirm: texts.save },
        })}
      onEdit={({ id }) =>
        dialogs.form({
          title: texts.editAgendaItem,
          width: 'medium',
          content: <AgendaItemForm id={id} hasSections={hasSections} />,
          buttons: { confirm: texts.save },
        })}
      removable
    />
  );
}
