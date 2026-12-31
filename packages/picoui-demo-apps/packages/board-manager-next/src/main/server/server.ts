import { defineServer } from 'domain-spec/server';

import { domain } from '../domain/domain.js';
import { access } from './access.js';
import { handlers } from './handlers.js';
import { rules } from './rules.js';
import type { User } from './user.js';

export { server };

const server = defineServer({
  domain,
  access,
  handlers,
  rules,
  userId: (user: User) => user.id,
});
