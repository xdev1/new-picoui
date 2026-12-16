import type { ComponentType } from 'react';

import type { TextBlock, ViewBlock } from '../../scripts/examples.js';

export type { ExampleBlock, ExampleDocument, ExamplePages };

// The pages written in Markdown, as `npm run examples` writes them (`.generated/examples/pages.ts`).

/**
 * The `document` of an example's script: the place its markup is in, so the same source finds its own elements on a
 * page of several examples.
 */
type ExampleDocument = Pick<Document, 'querySelector' | 'querySelectorAll'>;

/**
 * A part of a page: the start of a view, a piece of its text, or an example with the source and what runs of each
 * stack. What is before the first view (the title, the introduction) belongs to all of them.
 */
type ExampleBlock =
  | ViewBlock
  | TextBlock
  | {
    readonly kind: 'example';
    /** Left out for an example of React only. */
    readonly vanilla?: {
      /** The custom elements' markup: what runs and what is shown. */
      readonly html: string;
      /** The markup's script; left out for markup that needs none. */
      readonly script?: {
        readonly code: string;
        readonly setup: (document: ExampleDocument) => void;
      };
    };
    /** Left out for an example of the custom elements only. */
    readonly react?: {
      readonly code: string;
      readonly component: ComponentType;
    };
  };

/** The pages by their ids (the names of their files). */
type ExamplePages = Readonly<Record<string, readonly ExampleBlock[]>>;
