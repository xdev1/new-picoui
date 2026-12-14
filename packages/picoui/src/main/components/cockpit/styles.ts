import type { UiTheme } from '../../api/theme.js';
import { svgUrl } from '../nav-tree/styles.js';
import { DEFAULT_LOGO_CSS } from '../shared/logo.js';
import { themedStyleSheet } from '../shared/stylesheet.js';

export { cockpitStyleSheet };

// Tabler's `menu-2` and `x` (MIT).
const MENU = svgUrl(`<path d='M4 6h16M4 12h16M4 18h16'/>`, '2');
const CLOSE = svgUrl(`<path d='M18 6 6 18M6 6l12 12'/>`, '2');

// The cockpit's CSS, in its shadow root: the frame (the navigation and the content), the sidebar, the narrow layout's
// head line and drawer, the start page. The navigation is always a dark surface (`color-scheme: dark`, the top bar's
// ground); the content has the page's scheme.
const COCKPIT_CSS = /* css */ `
  :host {
    display: block;
    height: 100%;
    font-size: var(--param-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  button {
    font: inherit;
  }

  [hidden] {
    display: none;
  }

  :focus-visible {
    outline: 2px solid var(--param-accent-color);
    outline-offset: var(--param-focus-ring-offset);
  }

  .frame {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }

  .frame[data-layout='side'] {
    flex-direction: row;
  }

  .bar {
    flex: none;
  }

  /* The content, and the taskbar below it. */
  .main {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  /* The taskbar: a task per open item; a full bar scrolls sideways. */
  .taskbar {
    display: flex;
    flex: none;
    height: 2.75rem;
    overflow-x: auto;
    overscroll-behavior-x: none;
    scrollbar-width: none;
    border-top: 1px solid var(--param-divider-color);
    background: var(--param-hover-background-color);
    color: var(--param-muted-text-color);
    font-size: calc(var(--param-font-size) * 13 / 14);
    -webkit-user-select: none;
    user-select: none;
  }

  /* A task, like a tab hanging from the content: the active one on the content's ground, a line in the accent on top
     (over the bar's own line). */
  .task {
    display: flex;
    flex: 0 1 12.5rem;
    align-items: center;
    min-width: 6rem;
    margin-top: -1px;
    border-top: 2px solid transparent;
  }

  .task:hover {
    background: color-mix(in srgb, var(--param-text-color) 7%, transparent);
    color: var(--param-text-color);
  }

  .task[data-active] {
    border-top-color: var(--param-accent-color);
    background: var(--param-background-color);
    color: var(--param-text-color);
  }

  .task-button {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
    height: 100%;
    padding-block: 0;
    padding-inline: 0.75rem 0.25rem;
    border: 0;
    background: none;
    color: inherit;
    text-align: start;
    cursor: pointer;
  }

  .task-button:focus-visible {
    outline-offset: -2px;
  }

  .task-icon {
    flex: none;
    width: 1.125rem;
    height: 1.125rem;
    background: var(--param-accent-color);
    mask: center / contain no-repeat;
  }

  /* Without an icon: the label's initials in a frame, like the start page's cards. */
  .task-initials {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    border: 1px solid var(--param-divider-color);
    border-radius: 4px;
    font-size: 0.625rem;
    font-weight: 650;
  }

  .task-label {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* The close button: on the active task, under the pointer and with the focus in the task; always without hover. */
  .task-close {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    margin-inline-end: 0.375rem;
    padding: 0;
    border: 0;
    border-radius: var(--param-button-border-radius);
    background: none;
    color: var(--param-muted-text-color);
    cursor: pointer;
    opacity: 0;
  }

  .task[data-active] > .task-close,
  .task:hover > .task-close,
  .task:focus-within > .task-close {
    opacity: 1;
  }

  .task-close:hover {
    background: var(--param-active-background-color);
    color: var(--param-text-color);
  }

  .task-close > .action-icon {
    width: 0.875rem;
    height: 0.875rem;
  }

  @media (hover: none) {
    .task-close {
      opacity: 1;
    }
  }

  /* Only the content scrolls. */
  .content {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: none;
    background: var(--param-background-color);
    color: var(--param-text-color);
  }

  /* The sidebar (nav="side", and the narrow layout's drawer): the brand, the nav tree (it scrolls), the app's slot,
     the actions, the user. */
  .sidebar {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 0.75rem;
    width: 16.25rem;
    min-height: 0;
    padding: 0.75rem;
    background: #272a2f;
    color: var(--param-text-color);
    color-scheme: dark;
    font-size: calc(var(--param-font-size) * 13 / 14);
    -webkit-user-select: none;
    user-select: none;
  }

  .brand {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.25rem;
    margin-inline: -0.75rem;
    padding: 0 0.875rem 0.75rem 1.25rem;
    overflow: hidden;
    border-bottom: 1px solid var(--param-divider-color);
    color: inherit;
  }

  /* The brand as the button to the start page: the logo and the texts in it, laid out like the brand's. */
  .brand-button {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
    /* Room for its focus ring, inside the brand (which cuts what is outside). */
    margin: -0.25rem;
    padding: 0.25rem;
    border: 0;
    border-radius: var(--param-button-border-radius);
    background: none;
    color: inherit;
    text-align: start;
    cursor: pointer;
  }

  .brand-button:focus-visible {
    outline-offset: -2px;
  }

  .logo {
    display: grid;
    flex: none;
    place-items: center;
    color: var(--param-accent-color);
  }

  .logo ::slotted(*),
  .default-logo {
    display: block;
    width: 1.5rem;
    height: 1.5rem;
  }
${DEFAULT_LOGO_CSS}
  .brand-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .title,
  .subtitle {
    overflow: hidden;
    line-height: 1.2;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .title {
    font-size: calc(var(--param-font-size) * 15 / 14);
    font-weight: 650;
    letter-spacing: -0.01em;
  }

  .subtitle {
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
  }

  .nav {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }

  .tree {
    flex: 1 1 auto;
    min-height: 0;
  }

  .sidebar-end {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
  }

  .sidebar-end:not([data-filled]) {
    display: none;
  }

  .sidebar-foot {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.25rem;
    margin: 0 -0.75rem -0.75rem;
    padding: 0.5rem 0.75rem;
    border-top: 1px solid var(--param-divider-color);
  }

  .user {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 0.625rem;
    min-width: 0;
  }

  .user::part(button) {
    justify-content: flex-start;
    gap: 0.625rem;
    width: 100%;
    min-height: 0;
    padding: 0.25rem;
    text-align: start;
  }

  .avatar {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.875rem;
    height: 1.875rem;
    border-radius: 50%;
    object-fit: cover;
    background: color-mix(in srgb, var(--param-accent-color) 35%, #272a2f);
    color: #fff;
    font-size: calc(var(--param-small-font-size) * 0.92);
    font-weight: 650;
    letter-spacing: 0.02em;
  }

  .user-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .user-name,
  .user-detail {
    overflow: hidden;
    line-height: 1.25;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .user-name {
    font-weight: 600;
  }

  .user-detail {
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
    font-weight: 400;
  }

  .actions {
    display: flex;
    flex: none;
    margin-inline-start: auto;
  }

  .action::part(button),
  .icon-button::part(button) {
    width: 2rem;
    height: 2rem;
    min-height: 0;
    padding: 0;
    color: var(--param-muted-text-color);
  }

  .action:hover::part(button),
  .icon-button:hover::part(button) {
    color: var(--param-text-color);
  }

  .action-icon {
    display: block;
    width: 1.25rem;
    height: 1.25rem;
    background: currentColor;
    mask: center / contain no-repeat;
  }

  /* The button that opens the drawer, in the accent: the head line's mark, which has no logo. */
  .action-icon[data-icon='menu'] {
    background: var(--param-accent-color);
    mask-image: ${MENU};
  }

  .action-icon[data-icon='close'] {
    mask-image: ${CLOSE};
  }

  /* The narrow layout: a head line with the button that opens the drawer, and the app's name. */
  .head {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5rem;
    height: 3rem;
    padding: 0 0.5rem;
    background: #272a2f;
    color: var(--param-text-color);
    color-scheme: dark;
  }

  .head-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: inherit;
    font-size: calc(var(--param-font-size) * 15 / 14);
    font-weight: 600;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* What is pinned, at the head line's end: the groups (their icons in the accent), the actions, the user. */
  .head-pinned {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.125rem;
  }

  .head-pinned:empty {
    display: none;
  }

  .pinned-group .action-icon {
    background: var(--param-accent-color);
  }

  .pinned-initials {
    color: var(--param-accent-color);
    font-size: var(--param-small-font-size);
    font-weight: 650;
    letter-spacing: 0.02em;
  }

  .pinned-user {
    display: flex;
    margin-inline-start: 0.25rem;
  }

  .pinned-user::part(button) {
    min-height: 0;
    padding: 0.125rem;
    border-radius: 50%;
  }

  button.head-title {
    padding: 0;
    border: 0;
    background: none;
    text-align: start;
    cursor: pointer;
  }

  /* The drawer: a modal dialog at the start edge, as high as the window; it slides in. */
  .drawer {
    inset: 0 auto 0 0;
    width: min(18rem, 100vw - 3rem);
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0;
    padding: 0;
    overflow: visible;
    border: 0;
    background: none;
    transition: translate 200ms cubic-bezier(0.2, 0, 0, 1), overlay 200ms allow-discrete, display 200ms allow-discrete;
    translate: -100% 0;
  }

  .drawer:dir(rtl) {
    inset: 0 0 0 auto;
    translate: 100% 0;
  }

  .drawer[open] {
    display: flex;
    translate: 0 0;
  }

  @starting-style {
    .drawer[open] {
      translate: -100% 0;
    }
  }

  .drawer::backdrop {
    background: rgb(0 0 0 / 45%);
  }

  .drawer > .sidebar {
    width: 100%;
    height: 100%;
    padding-top: calc(0.75rem + env(safe-area-inset-top));
  }

  .drawer .brand {
    padding-inline-end: 0.5rem;
  }

  .drawer .brand-text {
    flex: 1;
  }

  /* The start page: the title, a filter, the items as cards by folder. */
  .start {
    max-width: 67.5rem;
    margin-inline: auto;
    padding: 2rem 1.5rem 3rem;
  }

  .start-top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem 2.25rem;
    margin-bottom: 1.75rem;
  }

  .start-title {
    margin: 0;
    font-size: calc(var(--param-large-font-size) * 1.2);
    font-weight: 700;
    line-height: 1.25;
  }

  .start-subtitle {
    margin: 0.125rem 0 0;
    color: var(--param-muted-text-color);
  }

  .start-filter {
    flex: 0 1 22.5rem;
    min-width: 15rem;
  }

  .start-filter::part(label) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .start-section + .start-section {
    margin-top: 1.5rem;
  }

  .start-heading {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0 0 0.625rem;
    color: var(--param-muted-text-color);
    font-size: calc(var(--param-small-font-size) * 0.92);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .start-heading > .icon {
    width: 1rem;
    height: 1rem;
    background: currentColor;
    mask: center / contain no-repeat;
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .card {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    width: 100%;
    height: 100%;
    padding: 0.875rem;
    border: 1px solid var(--param-divider-color);
    border-radius: var(--param-popup-border-radius);
    background: var(--param-field-background-color);
    color: inherit;
    text-align: start;
    cursor: pointer;
    transition: border-color 120ms, box-shadow 120ms;
  }

  .card:hover {
    border-color: var(--param-accent-color);
    box-shadow: 0 1px 4px rgb(0 0 0 / 8%);
  }

  /* The icon on a light ground of the accent; without one, the label's initials in a frame. */
  .card-icon {
    display: grid;
    flex: none;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: var(--param-button-border-radius);
    background: color-mix(in srgb, var(--param-accent-color) 11%, transparent);
    color: var(--param-accent-color);
    font-size: var(--param-small-font-size);
    font-weight: 650;
  }

  .card-icon:not([data-icon]) {
    border: 1px solid var(--param-divider-color);
    background: none;
    color: var(--param-muted-text-color);
  }

  .card-icon > .icon {
    width: 1.25rem;
    height: 1.25rem;
    background: currentColor;
    mask: center / contain no-repeat;
  }

  .card-text {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
    min-width: 0;
  }

  .card-label {
    font-weight: 600;
  }

  .card-description {
    display: -webkit-box;
    overflow: hidden;
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
    line-height: 1.35;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .start-empty {
    margin: 2rem 0;
    color: var(--param-muted-text-color);
    text-align: center;
  }

  @media (prefers-reduced-motion: reduce) {
    .drawer,
    .card {
      transition: none;
    }
  }
`;

function cockpitStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(COCKPIT_CSS, theme);
}
