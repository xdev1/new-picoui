export { exportReport, importRows };

// The made-up server of the toasts' examples: every call takes a moment.

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Exports the report; gives the name of its file. */
async function exportReport(): Promise<string> {
  await wait(1500);

  return 'report.pdf';
}

/** Imports the rows of a file; gives their number. The file "broken.csv" fails. */
async function importRows(file: string): Promise<number> {
  await wait(1500);

  if (file === 'broken.csv') {
    throw new Error('Line 12 is not valid.');
  }

  return 248;
}
