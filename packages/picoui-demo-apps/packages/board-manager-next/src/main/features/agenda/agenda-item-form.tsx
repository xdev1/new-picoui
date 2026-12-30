import { EntityForm } from 'app-kit';
import type { ReactElement } from 'react';

import { agendaItem } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { AgendaItemForm };

type AgendaItemFormProps = {
  /** Without it, a new one. */
  id?: string;
  /** The meeting of a new one. */
  meeting?: string;
  /** Whether the agenda has sections; without any, the form does not ask for one. */
  hasSections: boolean;
};

/** What an item of an agenda is about; its minutes have a form of their own. */
function AgendaItemForm({ id, meeting, hasSections }: AgendaItemFormProps): ReactElement {
  const t = useText();

  return (
    <EntityForm
      entity={agendaItem}
      id={id}
      fixed={meeting === undefined ? undefined : { meeting }}
      title={(each) => each?.title ?? t('newAgendaItem')}
    >
      {(field) => (
        <>
          <field.title label={t('title')} />
          {hasSections && <field.section label={t('section')} />}
          <field.presenter label={t('presenter')} />
          <field.duration label={t('duration')} />
          <field.description label={t('description')} />
        </>
      )}
    </EntityForm>
  );
}
