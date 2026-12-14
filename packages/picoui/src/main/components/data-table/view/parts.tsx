/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { ActionVariant, ButtonVariant, TableAction, TableContent, TableText } from '../../../index.js';
import type { VChildren, VProps } from '../../shared/vdom/types.js';
import { Fragment, h } from '../../shared/vdom/vdom.js';
import { CONTROL_TAGS } from '../controls.js';
import type { ActionItem } from '../core/actions.js';
import { variantOf } from '../core/actions.js';
import { textOf } from '../core/headers.js';
import { menuEntriesOf } from '../core/menu-entries.js';
import type { TableIcon } from '../icons.js';

export type { Place, PlaceLabel };
export { ActionList, Content, flag, Icon, IconButton, isPresent, Tag };

// Gives the app's content (a node, or a host's slotted content) its place: the name of the slot to render there.
type Place = (content: Node, label?: PlaceLabel) => string;

// The name of a place (a filter's, an editor's): its node refers to it by the id.
type PlaceLabel = { id: string; text: string };

// A state attribute: there (empty) or not.
function flag(on: boolean): '' | undefined {
  return on ? '' : undefined;
}

// Whether the app gave something to show.
function isPresent(content: TableContent | null | undefined): content is TableContent {
  return content !== null && content !== undefined && content !== '';
}

type IconProps = {
  // A built-in icon by its name, or an action's own CSS image.
  name?: TableIcon | undefined;
  image?: string | undefined;
};

function Icon({ name, image }: IconProps) {
  return (
    <span
      class="data-table__icon"
      data-icon={name}
      style={image === undefined ? undefined : `mask-image: ${image}`}
      aria-hidden="true"
    />
  );
}

type ContentProps = {
  content: TableContent | null | undefined;
  place: Place;
  label?: PlaceLabel | undefined;
};

// What the app renders: a text as it is, anything else at a place of its own: a slot, filled from the element's
// light DOM (see `ViewContext.place`).
function Content({ content, place, label }: ContentProps) {
  if (!isPresent(content)) {
    return null;
  }

  if (typeof content === 'string') {
    return content;
  }

  const name = place(content, label);

  return <slot key={name} name={name} />;
}

type TagProps = {
  // An internal control's tag (`CONTROL_TAGS`).
  of: keyof typeof CONTROL_TAGS;
  children?: unknown;
  [prop: string]: unknown;
};

// One of the table's controls (this package's elements, under their internal tags).
function Tag({ of, children, ...props }: TagProps) {
  return h(CONTROL_TAGS[of](), props as VProps, children as VChildren);
}

type IconButtonProps = {
  icon: TableIcon;
  // Its tooltip and accessible name.
  tip: string;
  onclick: () => void;
  disabled?: boolean | undefined;
  pressed?: boolean | undefined;
  expanded?: boolean | undefined;
  // Turning while busy (Reload while loading).
  busy?: boolean | undefined;
  variant?: ButtonVariant | undefined;
  // A further class, for a look of its own (the pager's round arrows).
  extraClass?: string | undefined;
};

// A quiet icon-only button of the table itself (Reload, Clear, a pager's arrow, a details toggle).
function IconButton(props: IconButtonProps) {
  const { icon, tip, onclick, disabled, pressed, expanded, busy, variant = 'subtle', extraClass } = props;

  return (
    <Tag
      of="button"
      class={extraClass === undefined ? 'data-table__icon-button' : `data-table__icon-button ${extraClass}`}
      type="button"
      variant={variant}
      disabled={disabled === true}
      aria-label={tip}
      aria-pressed={pressed === undefined ? undefined : String(pressed)}
      aria-expanded={expanded === undefined ? undefined : String(expanded)}
      data-tip={tip}
      data-busy={flag(busy === true)}
      onclick={onclick}
    >
      <Icon name={icon} />
    </Tag>
  );
}

// The app's variant as the button's: a tertiary action is a quiet button.
function buttonVariantOf(variant: ActionVariant): ButtonVariant {
  return variant === 'tertiary' ? 'subtle' : variant;
}

type ActionListProps<Row> = {
  items: readonly ActionItem<Row>[];
  invoke: (action: TableAction<Row>) => void;
  // In a row (the action column, a group header): quiet buttons, shown by `look`.
  row?: boolean;
  look?: 'icon' | 'label' | 'iconAndLabel' | undefined;
  // In the toolbar's start (pinned): quiet unless the app says otherwise.
  quiet?: boolean;
};

// Actions as buttons, action menus as menu buttons, in their order.
function ActionList<Row>({ items, invoke, row = false, look, quiet = false }: ActionListProps<Row>) {
  return (
    <>
      {items.map((item) => {
        const label = item.label === undefined ? undefined : textOf(item.label);
        const tip = item.tip === undefined ? undefined : textOf(item.tip as TableText);
        // In a row, `look` decides between the icon and the label where an action has both.
        const showIcon = item.icon !== undefined && (!row || look !== 'label' || label === undefined);
        const showLabel = label !== undefined && (!row || look !== 'icon' || item.icon === undefined);
        const iconOnly = !showLabel;
        const name = iconOnly ? label ?? tip : undefined;
        const variant = row || (quiet && variantOf(item) === 'secondary') ? 'subtle' : buttonVariantOf(variantOf(item));

        const shared = {
          key: item.key,
          class: 'data-table__action',
          variant: row && item.variant === 'danger' ? 'subtle' : variant,
          'data-action': item.key,
          'data-danger': flag(item.variant === 'danger'),
          'data-icon-only': flag(iconOnly),
          'aria-label': name,
          'data-tip': tip ?? (iconOnly ? label : undefined),
        };

        const content = (
          <>
            {showIcon && <Icon image={item.icon} />}
            {showLabel && <span class="data-table__action-label">{label}</span>}
          </>
        );

        return item.type === 'menu'
          ? (
            <Tag
              of="menuButton"
              {...shared}
              placement="bottom-end"
              chevronless={item.chevron === false}
              items={menuEntriesOf(item.actions, invoke)}
            >
              {content}
            </Tag>
          )
          : <Tag of="button" {...shared} type="button" onclick={() => invoke(item)}>{content}</Tag>;
      })}
    </>
  );
}
