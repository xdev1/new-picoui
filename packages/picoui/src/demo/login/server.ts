export { acmeIcon, signIn, signInWith };

// A made-up server of the login's page.

const ANSWER_MS = 1200;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// A made-up provider's logo, in its own colors.
const acmeIcon = `url("data:image/svg+xml,${
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><circle cx='12' cy='12' r='10' fill='#1971c2'/><path d='M7 16l5-9l5 9' fill='none' stroke='#fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>`,
  )
}")`;

// Never lets anybody in.
async function signIn(): Promise<void> {
  await wait(ANSWER_MS);

  throw new Error('Wrong user name or password.');
}

async function signInWith(providerId: string): Promise<void> {
  await wait(ANSWER_MS);

  if (providerId === 'acme') {
    throw new Error('Acme ID is not reachable right now.');
  }
}
