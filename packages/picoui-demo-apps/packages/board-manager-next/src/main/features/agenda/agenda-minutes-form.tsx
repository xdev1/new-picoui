import { EntityForm } from 'app-kit';
import type { ReactElement } from 'react';

import { domain } from '../../domain/domain.js';
import type { AgendaItemId } from '../../domain/ids.js';
import { texts } from '../../shared/texts.js';

export { AgendaMinutesForm };

type AgendaMinutesFormProps = {
  id: AgendaItemId;
  /** Its number, where it is not in a dialog. */
  number?: string;
};

/** What was discussed and decided about an item. */
function AgendaMinutesForm({ id, number }: AgendaMinutesFormProps): ReactElement {
  return (
    <EntityForm
      entity={domain.entities.agendaItem}
      id={id}
      title={(item) => [number, item?.title].filter(Boolean).join(' ')}
    >
      {(field) => (
        <>
          <field.minutes label={texts.minutes} description={texts.minutesHelp} />
          <field.decision label={texts.decision} description={texts.decisionHelp} />
        </>
      )}
    </EntityForm>
  );
}
