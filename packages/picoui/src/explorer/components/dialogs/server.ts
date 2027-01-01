export type { Person };
export { createPerson, importRows, loadPerson, renameFile, savePerson, updatePerson, uploadPart };

// The made-up server of the dialogs' examples: every call takes a moment.

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The number of the person created last.
let lastPerson = 100;

/** Creates a person, until `signal` stops it, and gives its number. The name "taken" is refused: it throws. */
async function createPerson(name: string, signal: AbortSignal): Promise<number> {
  await Promise.race([wait(1500), stopped(signal)]);

  if (name.toLowerCase() === 'taken') {
    throw new Error('This name is taken.');
  }

  lastPerson += 1;

  return lastPerson;
}

/** Renames a file, until `signal` stops it. The name "taken.pdf" is refused: it throws. */
async function renameFile(name: string, signal: AbortSignal): Promise<void> {
  await Promise.race([wait(1500), stopped(signal)]);

  if (name.toLowerCase() === 'taken.pdf') {
    throw new Error('A file of this name is there already.');
  }
}

// Rejects once the signal is aborted.
const stopped = (signal: AbortSignal) =>
  new Promise<never>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });

/** Saves a person; gives what went wrong, or `null`. The name "taken" is refused. */
async function savePerson(name: string): Promise<string | null> {
  await wait(700);

  return name.toLowerCase() === 'taken' ? 'This name is taken.' : null;
}

type Person = {
  name: string;
  email: string;
  role: string;
};

let person: Person = {
  name: 'Jane Doe',
  email: 'jane.doe@example.com',
  role: 'editor',
};

/** Loads the person to edit: as saved last. */
async function loadPerson(): Promise<Person> {
  await wait(1000);

  return person;
}

/** Saves the edited person. */
async function updatePerson(changed: Person): Promise<void> {
  await wait(1000);
  person = changed;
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
