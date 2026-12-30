import { EntityForm } from 'app-kit';
import type { ReactElement } from 'react';

import { membership } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';

export { MembershipForm };

type MembershipFormProps = {
  /** Without it, a new one. */
  id?: string;
  /** Of a new one, what it does not ask for. */
  fixed?: { board: string } | { person: string };
};

/** Who is on which board, and as what. */
function MembershipForm({ id, fixed }: MembershipFormProps): ReactElement {
  const t = useText();

  return (
    <EntityForm entity={membership} id={id} fixed={fixed} title={() => t('membership')}>
      {(field) => (
        <>
          <field.board label={t('board')} />
          <field.person label={t('person')} />
          <field.role label={t('role')} />
        </>
      )}
    </EntityForm>
  );
}
