import type { ReactNode } from 'react';

export { Anchor, Avatar, Badge, Grid, Group, Paper, Stack, Text, Title, VisuallyHidden };

// The app's layout and text parts: plain elements with the app's CSS (`app/board-manager.css`), their variants as
// attributes.

type Gap = 'none' | 'xs' | 'sm' | 'md' | 'lg';

type StackProps = {
  gap?: Gap;
  /** Indented, e.g. an item below its section's heading. */
  indent?: boolean;
  /** Takes the rest of a group's width, and may shrink. */
  fill?: boolean;
  className?: string;
  children?: ReactNode;
};

// A column of its children.
function Stack({ gap = 'md', indent = false, fill = false, className, children }: StackProps) {
  return (
    <div
      className={className === undefined ? 'board-manager__stack' : `board-manager__stack ${className}`}
      data-gap={gap}
      data-indent={indent ? '' : undefined}
      data-fill={fill ? '' : undefined}
    >
      {children}
    </div>
  );
}

type GroupProps = {
  gap?: Gap;
  justify?: 'start' | 'between';
  align?: 'center' | 'start';
  nowrap?: boolean;
  children?: ReactNode;
};

// A row of its children, which wraps unless `nowrap`.
function Group({ gap = 'md', justify = 'start', align = 'center', nowrap = false, children }: GroupProps) {
  return (
    <div
      className="board-manager__group"
      data-gap={gap}
      data-justify={justify}
      data-align={align}
      data-nowrap={nowrap ? '' : undefined}
    >
      {children}
    </div>
  );
}

type GridProps = {
  /** The most columns: one in a narrow app, then two, then (with 4) four. */
  columns: 2 | 4;
  children?: ReactNode;
};

// A grid of equal columns that follows the app's width (a container query), not the window's.
function Grid({ columns, children }: GridProps) {
  return (
    <div className="board-manager__grid-container">
      <div className="board-manager__grid" data-columns={columns}>{children}</div>
    </div>
  );
}

type TextProps = {
  size?: 'xs' | 'sm' | 'md';
  dimmed?: boolean;
  strong?: boolean;
  italic?: boolean;
  /** One line, cut with an ellipsis. */
  truncate?: boolean;
  /** Inline (a `<span>`), not a block. */
  span?: boolean;
  children?: ReactNode;
};

function Text(
  { size = 'md', dimmed = false, strong = false, italic = false, truncate = false, span = false, children }: TextProps,
) {
  const Tag = span ? 'span' : 'div';

  return (
    <Tag
      className="board-manager__text"
      data-size={size}
      data-dimmed={dimmed ? '' : undefined}
      data-strong={strong ? '' : undefined}
      data-italic={italic ? '' : undefined}
      data-truncate={truncate ? '' : undefined}
    >
      {children}
    </Tag>
  );
}

type TitleProps = {
  order: 2 | 3 | 4;
  children?: ReactNode;
};

function Title({ order, children }: TitleProps) {
  const Tag = `h${order}` as const;

  return <Tag className="board-manager__title">{children}</Tag>;
}

type BadgeProps = {
  /** `light` (the default): the accent's tint; `filled`: the accent; `outline`: only its border. */
  variant?: 'light' | 'filled' | 'outline';
  /** In gray, not the accent: nothing to look at (a count of none, a cancelled meeting). */
  gray?: boolean;
  children?: ReactNode;
};

function Badge({ variant = 'light', gray = false, children }: BadgeProps) {
  return (
    <span className="board-manager__badge" data-variant={variant} data-gray={gray ? '' : undefined}>
      {children}
    </span>
  );
}

type PaperProps = {
  /** At most a text's width (the minutes as a document). */
  narrow?: boolean;
  children?: ReactNode;
};

// A box with a border.
function Paper({ narrow = false, children }: PaperProps) {
  return <div className="board-manager__paper" data-narrow={narrow ? '' : undefined}>{children}</div>;
}

type AvatarProps = {
  name: string;
};

// A person's initials in a circle.
function Avatar({ name }: AvatarProps) {
  const words = name.trim().split(/\s+/);
  const initials = `${words[0]?.[0] ?? ''}${words.length > 1 ? words.at(-1)?.[0] ?? '' : ''}`.toUpperCase();

  return <span className="board-manager__avatar" aria-hidden>{initials}</span>;
}

type AnchorProps = {
  href: string;
  /** Opens in a new tab. */
  external?: boolean;
  className?: string;
  children?: ReactNode;
};

// A plain link in the app's look (a link of the router is the kit's `AnchorLink`).
function Anchor({ href, external = false, className, children }: AnchorProps) {
  return (
    <a
      href={href}
      className={className === undefined ? 'app-kit__link' : `app-kit__link ${className}`}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}

type VisuallyHiddenProps = {
  children?: ReactNode;
};

// Only for screen readers.
function VisuallyHidden({ children }: VisuallyHiddenProps) {
  return <span className="board-manager__visually-hidden">{children}</span>;
}
