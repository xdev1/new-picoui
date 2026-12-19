import type { ComponentType } from 'react';
import type { Component } from 'vue';

import type { TextBlock, ViewBlock } from '../../scripts/examples.js';

export type { ExampleBlock, ExampleDocument, ExamplePages, PageOverviews };

// The pages written in Markdown, as `npm run examples` writes them (`.generated/examples/pages.ts`).

/**
 * The `document` of an example's script: the place its markup is in, so the same source finds its own elements on a
 * page of several examples. `createElement` is the page's.
 */
type ExampleDocument = Pick<Document, 'createElement' | 'querySelector' | 'querySelectorAll'>;

/** An example's sources as the HTML of a `<code>` each, their syntax highlighted: what the page shows. */
type HighlightedSources = readonly string[];

/**
 * A part of a page: the start of a view, a piece of its text, or an example with the source and what runs of each
 * stack. What is before the first view (the title, the introduction) belongs to all of them.
 */
type ExampleBlock =
  | ViewBlock
  | TextBlock
  | {
    readonly kind: 'example';
    /** Left out for an example of the components only (React, Vue). */
    readonly vanilla?: {
      /** The custom elements' markup: what runs. */
      readonly html: string;
      /** The markup's script; left out for markup that needs none. */
      readonly script?: {
        readonly code: string;
        readonly setup: (document: ExampleDocument) => void;
      };
      readonly highlighted: HighlightedSources;
    };
    /** Left out for an example of the custom elements only. */
    readonly react?: {
      readonly code: string;
      readonly highlighted: HighlightedSources;
      readonly component: ComponentType;
    };
    /**
     * There is one with every React one, except an example of React only; `highlighted` has its further components
     * too, before it.
     */
    readonly vue?: {
      readonly code: string;
      readonly highlighted: HighlightedSources;
      readonly component: Component;
    };
  };

/** The pages by their ids (the names of their files). */
type ExamplePages = Readonly<Record<string, readonly ExampleBlock[]>>;

/**
 * The overviews of the pages, by their ids: the text as HTML, and its live demos, each the custom elements' markup and
 * its script, for the place of its index in the text (`data-demo`).
 */
type PageOverviews = Readonly<
  Record<string, {
    readonly html: string;
    readonly demos: readonly {
      readonly html: string;
      readonly setup?: (document: ExampleDocument) => void;
    }[];
  }>
>;
