// Makes a user, or gives one a new password: npm run save-user -- ada "Ada Lovelace" --administrator
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { parseArgs } from 'node:util';
import { MIN_PASSWORD_LENGTH } from 'configuration/administration/api';

import { AccountStore } from './account-store.js';
import { readDataFolder } from './config.js';

const { positionals: [login, name], values: { administrator: isAdministrator } } = parseArgs({
  allowPositionals: true,
  options: { administrator: { type: 'boolean', default: false } },
});

if (!login || !name) {
  console.error('For example: npm run save-user -- ada "Ada Lovelace" --administrator');
  process.exit(1);
}

const accounts = new AccountStore(readDataFolder());

// Asked for, not an argument: that would stay in the shell's history. What is typed is not shown.
process.stdout.write(`Password of ${login}: `);

const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
const input = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY });
const password = await input.question('');

input.close();
console.log('');

if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`Not saved: a password has at least ${MIN_PASSWORD_LENGTH} characters.`);
  process.exitCode = 1;
} else {
  await accounts.saveUser(login, name, password);

  if (isAdministrator) {
    accounts.makeAdministrator(login);
  }

  console.log(`Saved: ${name} (${login}).`);
}

accounts.close();
