import type { MountedContent, VElement, VNode } from 'picoui/internal';
import { mountContent, render } from 'picoui/internal';

import type { ViewContent } from '../api/index.js';
import { defineView } from './view.js';

export type { Shown };
export { childOf, createContentPlace, nodeOf };

/**
 * What the kit's views show at a place: the app's content, or an element of theirs in a tree of the
 * virtual DOM.
 */
type Shown = ViewContent | VElement;

type Text = string | number | false | null | undefined;

const isText = (content: Shown): content is Text =>
  content == null || content === false || typeof content !== 'object'
    && typeof content !== 'function';

const textOf = (content: Text): string => (content == null || content === false ? '' : String(content));

const isElement = (content: unknown): content is VElement =>
  typeof content === 'object' && content !== null && 'tagName' in content && 'props' in content && 'children' in content
  && !(content instanceof Node);

/**
 * Shows one content after another in an element: the same kind of content is brought up to date,
 * not made anew.
 */
function createContentPlace(element: HTMLElement): { show(content: Shown): void; end(): void } {
  let mounted: MountedContent | undefined;
  let isTree = false;

  const end = () => {
    mounted?.unmount();
    mounted = undefined;
  };

  return {
    end,
    show: (content) => {
      if (isElement(content)) {
        end();

        if (!isTree) {
          element.replaceChildren();
        }

        render(content, element);
        isTree = true;

        return;
      }

      isTree = false;

      if (isText(content) || content instanceof Node) {
        end();

        // The same node stays, with its focus.
        if (isText(content) || element.childNodes.length !== 1 || element.firstChild !== content) {
          element.replaceChildren(isText(content) ? textOf(content) : content);
        }
      } else if (mounted === undefined) {
        mounted = mountContent(element, content);
      } else {
        mounted.update(content);
      }
    },
  };
}

const contentView = defineView<{ readonly content: Shown }>('content', (element) => {
  const place = createContentPlace(element);

  return { show: ({ content }) => place.show(content), end: place.end };
});

/** A content as a child in a tree of the virtual DOM. */
const childOf = (content: Shown): VNode =>
  isText(content) ? textOf(content) : isElement(content) ? content : contentView({ content });

/** A content as picoui's data table and dialogs take it: a text or a node. */
const nodeOf = (content: Shown): string | Node =>
  isText(content) ? textOf(content) : content instanceof Node ? content : contentView.node({ content });
