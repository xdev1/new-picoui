import { EntityForm } from 'app-kit';
import type { ReactElement } from 'react';

import { domain } from '../../domain/domain.js';
import type { AgendaItemId, MeetingId } from '../../domain/ids.js';
import { texts } from '../../shared/texts.js';

export { AgendaItemForm };

type AgendaItemFormProps = {
  /** Without it, a new one. */
  id?: AgendaItemId;
  /** The meeting of a new one. */
  meeting?: MeetingId;
  /** Whether the agenda has sections; without any, the form does not ask for one. */
  hasSections: boolean;
};

/** What an item of an agenda is about, in a dialog; its minutes have a form of their own. */
function AgendaItemForm({ id, meeting, hasSections }: AgendaItemFormProps): ReactElement {
  return (
    <EntityForm
      entity={domain.entities.agendaItem}
      id={id}
      fixed={meeting && { meeting }}
      title={(item) => item?.title ?? texts.newAgendaItem}
    >
      {(field) => (
        <>
          <field.title label={texts.title} />
          {hasSections && <field.section label={texts.section} show="title" />}
          <field.presenter label={texts.presenter} show="name" />
          <field.duration label={texts.duration} />
          <field.description label={texts.description} />
        </>
      )}
    </EntityForm>
  );
}
