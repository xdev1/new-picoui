import { EntityTable, useRouter } from 'app-kit';
import type { ReactElement } from 'react';

import { useDialogs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { BoardId } from '../../domain/ids.js';
import { roleNames, texts } from '../../shared/texts.js';
import { MembershipForm } from '../members/membership-form.js';

export { BoardMembers };

/** Who is on a board, as what and since when. */
function BoardMembers({ board }: { board: BoardId }): ReactElement {
  const { navigate } = useRouter();
  const dialogs = useDialogs();

  return (
    <EntityTable
      entity={domain.entities.membership}
      title={texts.members}
      where={{ board }}
      sort="role"
      columns={{
        'person.name': texts.person,
        'organization.name': texts.organization,
        email: { label: texts.email, hidden: true },
        role: { label: texts.role, labels: roleNames },
        since: texts.since,
      }}
      onNew={() =>
        dialogs.form({
          title: texts.addMember,
          content: <MembershipForm fixed={{ board }} />,
          buttons: { confirm: texts.add },
        })}
      onOpen={({ person }) => navigate(`/members/${person}`)}
      onEdit={({ id }) =>
        dialogs.form({
          title: texts.editMembership,
          content: <MembershipForm id={id} />,
          buttons: { confirm: texts.save },
        })}
      removable
    />
  );
}
