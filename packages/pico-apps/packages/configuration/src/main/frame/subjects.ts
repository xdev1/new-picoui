import type { ReactNode } from 'react';

export type { Entry, Subject };
export { matchesOf };

/** An entry of a subject's tree, with its page. */
type Entry = {
  /** Unique in its subject, the last segment of its URL. */
  readonly id: string;
  readonly label: string;
  readonly page: ReactNode;
  /** What the search finds it by, besides its label: the settings on its page. */
  readonly keywords: string;
  readonly icon?: string;
  /** The heading above it in its subject's tree. */
  readonly group?: string;
};

/** A module of the frame, with a tree of its own. */
type Subject = {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly entries: readonly Entry[];
};

/** The entries of every subject that have each word of the text; a subject without one is left out. */
function matchesOf(subjects: readonly Subject[], text: string): readonly Subject[] {
  const words = text.toLowerCase().split(/\s+/).filter((word) => word !== '');

  return subjects
    .map((subject) => ({
      ...subject,
      entries: subject.entries.filter(({ label, keywords }) => {
        const content = `${subject.label} ${label} ${keywords}`.toLowerCase();

        return words.every((word) => content.includes(word));
      }),
    }))
    .filter(({ entries }) => entries.length > 0);
}
