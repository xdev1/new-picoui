export type { AvatarElement, AvatarShape, AvatarSize };

/**
 * Who or what something is about, as a small picture: a person's photo, else the initials of the
 * name; for a thing without a name's initials (a channel, a team) an icon.
 *
 * @tagname ui-avatar
 * @slot - In place of the initials, e.g. an icon. A picture that loads covers it.
 * @csspart avatar - The circle or the square.
 * @csspart image - The picture.
 */
declare class AvatarElement extends HTMLElement {
  /**
   * The name of who or what it shows: its initials show without a picture, and assistive tech
   * reads it. Without one the avatar is only decoration.
   *
   * @default ''
   * @attr name
   * @reflect
   */
  name: string;

  /**
   * The address of the picture. Without one, and while it does not load, the initials show.
   *
   * @default ''
   * @attr src
   * @reflect
   */
  src: string;

  /**
   * How large it is.
   *
   * @default 'medium'
   * @attr size
   * @reflect
   */
  size: AvatarSize;

  /**
   * Its outline: a circle for a person, a square with round corners for anything else.
   *
   * @default 'circle'
   * @attr shape
   * @reflect
   */
  shape: AvatarShape;
}

/**
 * How large an avatar is: `small` (24px at the default text size) for a row of a table or a list,
 * `medium` (32px, the default), `large` (48px) for a header, `extra-large` (80px) for a profile.
 */
type AvatarSize = 'small' | 'medium' | 'large' | 'extra-large';

/**
 * An avatar's outline: `circle` (the default) for a person, `square` (with round corners) for
 * anything else: a workspace, a team, an account.
 */
type AvatarShape = 'circle' | 'square';
