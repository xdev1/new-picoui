import { serverFor } from 'domain-spec/server';

import type { BoardId, PersonId } from '../domain/ids.js';

export type { User };
export { allow, handle, onCreate, onSave };

/** Who asks for the records and changes them. */
type User = {
  readonly id: PersonId;
  readonly isAdmin: boolean;
  readonly boards: readonly BoardId[];
  readonly chairedBoards: readonly BoardId[];
};

const { allow, handle, onCreate, onSave } = serverFor<User>();
