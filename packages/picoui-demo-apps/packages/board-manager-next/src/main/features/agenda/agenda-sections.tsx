import { EntityForm, EntityTable } from 'app-kit';
import type { ReactElement } from 'react';

import { useDialogs } from 'picoui/react';

import { agendaSection } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { AgendaSections };

type AgendaSectionsProps = { meeting: string };

/** The sections of a meeting's agenda, in their order. */
function AgendaSections({ meeting }: AgendaSectionsProps): ReactElement {
  const t = useText();
  const dialogs = useDialogs();

  return (
    <EntityTable
      entity={agendaSection}
      where={{ meeting }}
      columns={{ title: t('title') }}
      numbered
      onNew={() =>
        dialogs.form({
          title: t('newSection'),
          content: <SectionForm meeting={meeting} />,
          buttons: { confirm: t('save') },
        })}
      onEdit={({ id }) =>
        dialogs.form({
          title: t('editSection'),
          content: <SectionForm id={id} />,
          buttons: { confirm: t('save') },
        })}
      removable
    />
  );
}

type SectionFormProps = { id?: string; meeting?: string };

function SectionForm({ id, meeting }: SectionFormProps) {
  const t = useText();

  return (
    <EntityForm
      entity={agendaSection}
      id={id}
      fixed={meeting === undefined ? undefined : { meeting }}
      title={(each) => each?.title ?? t('newSection')}
    >
      {(field) => <field.title label={t('title')} />}
    </EntityForm>
  );
}
