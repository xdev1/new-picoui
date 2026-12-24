import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export { hashPassword, verifyPassword };

const KEY_LENGTH = 32;

// OWASP's: 64 MB and about 0.2 s for each.
const cost = { N: 2 ** 16, r: 8, p: 2, maxmem: 2 ** 27 } as const;

/** The text to store for a password: a salt of its own and the hash (scrypt). */
async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);

  return `${salt.toString('base64url')}.${(await keyOf(password, salt)).toString('base64url')}`;
}

/** Whether it is the password of the stored text; without one `false`, after the same time. */
async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  const [salt = '', key = ''] = (stored ?? '').split('.');
  const expected = Buffer.from(key, 'base64url');
  const actual = await keyOf(password, Buffer.from(salt, 'base64url'));

  return expected.length === KEY_LENGTH && timingSafeEqual(actual, expected);
}

function keyOf(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // One text per password, however a keyboard writes its accents.
    scrypt(password.normalize('NFC'), salt, KEY_LENGTH, cost, (error, key) => {
      if (error === null) {
        resolve(key);
      } else {
        reject(error);
      }
    });
  });
}
