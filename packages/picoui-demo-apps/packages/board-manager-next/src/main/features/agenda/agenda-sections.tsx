import { EntityForm, EntityTable } from 'app-kit';
import type { ReactElement } from 'react';

import { useDialogs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { AgendaSectionId, MeetingId } from '../../domain/ids.js';
import { texts } from '../../shared/texts.js';

export { AgendaSections };

/** The sections of a meeting's agenda, in their order. */
function AgendaSections({ meeting }: { meeting: MeetingId }): ReactElement {
  const dialogs = useDialogs();

  return (
    <EntityTable
      entity={domain.entities.agendaSection}
      where={{ meeting }}
      columns={{ title: texts.title }}
      numbered
      onNew={() =>
        dialogs.form({
          title: texts.newSection,
          content: <SectionForm meeting={meeting} />,
          buttons: { confirm: texts.save },
        })}
      onEdit={({ id }) =>
        dialogs.form({
          title: texts.editSection,
          content: <SectionForm id={id} />,
          buttons: { confirm: texts.save },
        })}
      removable
    />
  );
}

type SectionFormProps = {
  /** Without it, a new one. */
  id?: AgendaSectionId;
  /** The meeting of a new one. */
  meeting?: MeetingId;
};

function SectionForm({ id, meeting }: SectionFormProps) {
  return (
    <EntityForm
      entity={domain.entities.agendaSection}
      id={id}
      fixed={meeting && { meeting }}
      title={(section) => section?.title ?? texts.newSection}
    >
      {(field) => <field.title label={texts.title} />}
    </EntityForm>
  );
}
