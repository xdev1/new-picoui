export type { Note };
export { MAX_TEXT_LENGTH, MAX_TITLE_LENGTH };

const MAX_TITLE_LENGTH = 1000;
const MAX_TEXT_LENGTH = 100_000;

/** A note, as the app and its server have it. */
type Note = {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  /** An ISO 8601 moment. */
  readonly createdAt: string;
};
