import { EntityForm } from 'app-kit';
import type { ReactElement } from 'react';

import { domain } from '../../domain/domain.js';
import type { BoardId, MembershipId, PersonId } from '../../domain/ids.js';
import { roleNames, texts } from '../../shared/texts.js';

export { MembershipForm };

type MembershipFormProps = {
  /** Without it, a new one. */
  id?: MembershipId;
  /** Of a new one, what it does not ask for. */
  fixed?: { board: BoardId } | { person: PersonId };
};

/** Who is on which board, and as what: in a dialog. */
function MembershipForm({ id, fixed }: MembershipFormProps): ReactElement {
  return (
    <EntityForm
      entity={domain.entities.membership}
      id={id}
      fixed={fixed}
      include={{ board: ['name'], person: ['name'] }}
      title={(membership) =>
        membership === undefined
          ? texts.membership
          : `${membership.related.person?.name}, ${membership.related.board?.name}`}
    >
      {(field) => (
        <>
          <field.board label={texts.board} show="name" />
          <field.person label={texts.person} show="name" />
          <field.role label={texts.role} labels={roleNames} />
        </>
      )}
    </EntityForm>
  );
}
