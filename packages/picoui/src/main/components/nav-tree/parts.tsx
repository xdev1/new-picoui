/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { IconContent, NavTreeBadge } from '../../index.js';
import { Icon } from '../shared/app-content.js';
import { Fragment, h } from '../shared/vdom/vdom.js';

export { badgeOf, iconOf };

// What the navigation elements share (the nav tree, the top bar); their CSS: `.icon` each its own, `navTreeBadgeCss`.

// An icon of the app; none without one.
function iconOf(icon: IconContent | undefined) {
  return icon === undefined ? null : <Icon class="icon" icon={icon} />;
}

// `neutral` without a text shows nothing; with a `label`, that is read in place of the visible badge.
function badgeOf(badge: NavTreeBadge | undefined) {
  if (badge === undefined) {
    return null;
  }

  const tone = badge.tone ?? 'neutral';
  const text = badge.text ?? '';

  return (
    <>
      {text === '' && tone === 'neutral' ? null : (
        <span
          class="badge"
          data-tone={tone}
          data-dot={text === '' ? '' : undefined}
          aria-hidden={badge.label === undefined && text !== '' ? undefined : 'true'}
        >
          {text}
        </span>
      )}
      {badge.label === undefined ? null : <span class="badge-label">{badge.label}</span>}
    </>
  );
}
