/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { IconContent, NavTreeAction, NavTreeBadge } from '../../index.js';
import { Icon } from '../shared/app-content.js';
import { withTooltip } from '../shared/tooltip.js';
import type { VElement } from '../shared/vdom/types.js';
import { Fragment, h } from '../shared/vdom/vdom.js';

export { actionOf, badgeOf, iconOf };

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

// An item's action: this package's subtle button with only its icon, named by its label (also its tooltip); a toggle
// says whether it is on. A tab stop of its own: nothing else reaches it from the keyboard.
function actionOf(action: NavTreeAction, buttonTag: string, tooltipTag: string): VElement {
  return withTooltip(
    tooltipTag,
    action.label,
    h(
      buttonTag,
      {
        class: 'item-action',
        type: 'button',
        variant: 'subtle',
        'aria-label': action.label,
        'aria-pressed': action.pressed === undefined ? undefined : String(action.pressed),
        onclick: () => action.onSelect(),
      },
      <Icon class="item-action-icon" icon={action.icon} />,
    ),
  );
}
