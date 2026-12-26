/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/avatar/avatar-element.js';
import type { AvatarShape, AvatarSize } from '../../index.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { AvatarElement };

const avatarSizes = ['small', 'medium', 'large', 'extra-large'] as const satisfies readonly AvatarSize[];

const avatarShapes = ['circle', 'square'] as const satisfies readonly AvatarShape[];

// A name's initials, as people's are written: the first letters of its first and its last word, of one word its
// first two letters, in upper case. A word is what has a letter or a digit.
function initialsOf(name: string): string {
  const words = name.split(/[\s\-_/+&]+/).filter((word) => /\p{L}|\p{N}/u.test(word));
  const [first = ''] = words;
  const last = words.length > 1 ? words.at(-1) : undefined;

  return (last === undefined ? first.slice(0, 2) : `${first.charAt(0)}${last.charAt(0)}`).toUpperCase();
}

const avatarElementCss = /* css */ `
  :host {
    display: inline-block;
    flex: none;
    vertical-align: middle;
    font-family: var(--ui-font-family);
    font-size: var(--ui-large-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  .avatar {
    display: grid;
    place-items: center;
    width: 2em;
    height: 2em;
    overflow: hidden;
    border-radius: 50%;
    background: color-mix(in srgb, var(--ui-accent-color) 14%, var(--ui-background-color));
    color: var(--ui-accent-color);
    user-select: none;

    &[data-shape='square'] {
      border-radius: var(--ui-border-radius);
    }

    &[data-size='small'] {
      width: 1.5em;
      height: 1.5em;
    }

    &[data-size='large'] {
      width: 3em;
      height: 3em;
    }

    &[data-size='extra-large'] {
      width: 5em;
      height: 5em;
    }
  }

  /* The initials, or the app's icon: 40% of the avatar, the size on the text itself. */
  .content {
    display: grid;
    place-items: center;
    font-size: 0.8em;
    font-weight: 600;
    line-height: 1;

    [data-size='small'] > & {
      font-size: 0.6em;
    }

    [data-size='large'] > & {
      font-size: 1.2em;
    }

    [data-size='extra-large'] > & {
      font-size: 2em;
    }
  }

  .image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* The system's few colors take the ground away. */
  @media (forced-colors: active) {
    .avatar {
      border: 1px solid CanvasText;
    }
  }
`;

/**
 * An avatar: who or what something is about, as a small picture: the picture of `src`, else the element's content
 * (an icon), else the initials of `name`. In a `size` of four and as a circle or a square (`shape`). Only a
 * display.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-avatar name="Priya Nair" src="/people/priya.jpg"></app-avatar>
 * ```
 */
class AvatarElement extends component({
  props: {
    name: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    src: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    size: {
      type: String,
      default: 'medium' as AvatarSize,
      check: (value) => avatarSizes.includes(value),
      attr: { reflected: true },
    },
    shape: {
      type: String,
      default: 'circle' as AvatarShape,
      check: (value) => avatarShapes.includes(value),
      attr: { reflected: true },
    },
  },
  styles: themedStyles(avatarElementCss),
}) implements api.AvatarElement {
  readonly #host = createHost(this, () => this.#render());

  readonly #internals = this.attachInternals();

  /** The picture that did not load: not shown again until `src` is another one. */
  #failed = '';

  #render(): VElement {
    const { name, src, size, shape } = this;
    const pictured = src !== '' && src !== this.#failed;

    // An image for assistive tech only with a name; else decoration.
    this.#internals.role = name === '' ? null : 'img';
    this.#internals.ariaLabel = name === '' ? null : name;
    this.#internals.ariaHidden = name === '' ? 'true' : null;

    return (
      <span class="avatar" part="avatar" data-size={size} data-shape={shape}>
        {pictured
          ? (
            <img
              key="image"
              class="image"
              part="image"
              src={src}
              alt=""
              onerror={() => {
                this.#failed = src;
                this.#host.requestUpdate();
              }}
            />
          )
          : (
            <span key="content" class="content" aria-hidden="true">
              <slot>{initialsOf(name)}</slot>
            </span>
          )}
      </span>
    );
  }
}
