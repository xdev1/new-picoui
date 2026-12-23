export type { Person };
export { importRows, loadPerson, savePerson, updatePerson, uploadPart };

// The made-up server of the dialogs' examples: every call takes a moment.

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
