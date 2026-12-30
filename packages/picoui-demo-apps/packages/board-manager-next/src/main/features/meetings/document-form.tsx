import { EntityForm } from 'app-kit';
import type { ReactElement } from 'react';

import { document } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { DocumentForm };

type DocumentFormProps = { id: string };

/** A document's name. */
function DocumentForm({ id }: DocumentFormProps): ReactElement {
  const t = useText();

  return (
    <EntityForm entity={document} id={id} title={(each) => each?.name ?? ''}>
      {(field) => <field.name label={t('name')} />}
    </EntityForm>
  );
}
