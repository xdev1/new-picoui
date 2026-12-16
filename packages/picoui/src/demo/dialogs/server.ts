export { importRows, savePerson, uploadPart };

// The made-up server of the dialogs' examples: every call takes a moment.

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Saves a person; gives what went wrong, or `null`. The name "taken" is refused. */
async function savePerson(name: string): Promise<string | null> {
  await wait(700);

  return name.toLowerCase() === 'taken' ? 'This name is taken.' : null;
}

/** Imports the rows of a file; gives their number. */
async function importRows(): Promise<number> {
  await wait(1200);

  return 248;
}

/** Uploads one part of a file. */
async function uploadPart(): Promise<void> {
  await wait(300);
}
