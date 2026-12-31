import { defineEngine } from 'domain-spec/engine';

import { domain } from '../domain/domain.js';
import { access } from './access.js';
import { handlers } from './handlers.js';
import { rules } from './rules.js';
import type { User } from './user.js';

export { engine };

const engine = defineEngine({
  domain,
  access,
  handlers,
  rules,
  userId: (user: User) => user.id,
});
