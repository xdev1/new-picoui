import type { VElement } from 'picoui/internal';
import { createRegistry, h } from 'picoui/internal';

export type { View, ViewOf };
export { defineView };

/** A part of the views that draws into an element of its own while that is in the document. */
type View<P> = {
  /** Draws what the props say: when the element comes into the document, and with other props. */
  show(props: P): void;
  /** The element left the document; it may come back (`show()`). */
  end?(): void;
};

type ViewElement<P> = HTMLElement & { props: P };

type ViewOf<P> = {
  /** The part in a tree of the virtual DOM. */
  (props: P, key?: string): VElement;
  /** The part as a node. */
  node(props: P): ViewElement<P>;
};

/**
 * A part of the views, as an internal custom element in the app's own DOM, so the app's CSS reaches
 * what is in it. It has no box of its own.
 */
function defineView<P extends object>(name: string, viewOf: (element: HTMLElement) => View<P>): ViewOf<P> {
  // Made on first use: a server has no elements.
  const tagOf = createRegistry(`app-kit-${name}`, () =>
    class extends HTMLElement implements ViewElement<P> {
      #props: P | undefined;

      #view: View<P> | undefined;

      get props(): P {
        return this.#props as P;
      }

      set props(props: P) {
        this.#props = props;
        this.#show();
      }

      connectedCallback(): void {
        this.style.display = 'contents';
        this.#show();
      }

      // A move takes it out and puts it in again at once: only one that stays out ends.
      disconnectedCallback(): void {
        queueMicrotask(() => {
          if (!this.isConnected) {
            this.#view?.end?.();
          }
        });
      }

      #show(): void {
        if (this.isConnected && this.#props !== undefined) {
          this.#view ??= viewOf(this);
          this.#view.show(this.#props);
        }
      }
    });

  return Object.assign(
    (props: P, key?: string) => h(tagOf(), { key, props }),
    {
      node: (props: P) => {
        const element = document.createElement(tagOf()) as ViewElement<P>;

        element.props = props;

        return element;
      },
    },
  );
}
