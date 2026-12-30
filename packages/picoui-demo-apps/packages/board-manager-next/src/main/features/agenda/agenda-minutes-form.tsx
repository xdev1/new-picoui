import { EntityForm } from 'app-kit';
import type { ReactElement } from 'react';

import { agendaItem } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { AgendaMinutesForm };

type AgendaMinutesFormProps = {
  id: string;
  /** Its heading, where it is not in a dialog. */
  title?: string;
};

/** What was discussed and decided about an item. */
function AgendaMinutesForm({ id, title }: AgendaMinutesFormProps): ReactElement {
  const t = useText();

  return (
    <EntityForm entity={agendaItem} id={id} title={(each) => title ?? each?.title ?? ''}>
      {(field) => (
        <>
          <field.minutes label={t('minutes')} />
          <field.decision label={t('decision')} />
        </>
      )}
    </EntityForm>
  );
}
