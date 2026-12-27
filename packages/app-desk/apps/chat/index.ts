import { css, html, LitElement, nothing } from 'lit';
import { cache } from 'lit/directives/cache.js';
import { repeat } from 'lit/directives/repeat.js';

import type {
  AppFrameCrumb,
  AppFrameNavigateDetail,
  AvatarSize,
  ListDetailGroup,
  ListDetailItem,
  ListDetailSelectDetail,
  MenuEntry,
  RowQuery,
  TableController,
  TextareaFieldElement,
  TextFieldElement,
} from 'picoui';
import { createDataTableController, DialogsController, singleRowAction, ToastsController } from 'picoui';
import 'picoui/app-frame';
import 'picoui/autocomplete-field';
import 'picoui/avatar';
import 'picoui/button';
import 'picoui/context-menu';
import 'picoui/data-table';
import 'picoui/form-layout';
import 'picoui/link';
import 'picoui/list-detail';
import 'picoui/menu-button';
import 'picoui/page-header';
import 'picoui/status-view';
import 'picoui/switch';
import 'picoui/text-field';
import 'picoui/textarea-field';
import 'picoui/tooltip';

import type { AppHost, AppManifest } from '../../src/main/apps.js';
import { cards } from './cards.js';
import { icons } from './icons.js';
import type {
  ChannelKind,
  ChannelQuery,
  ChannelRecord,
  ChatPort,
  FoundMessage,
  Message,
  PersonRecord,
} from './ports.js';
import { chatOf, DIRECT_LIMIT } from './ports.js';
import { markedParts, parseSearch, quoted, tokenAt } from './search.js';

export { ChatApp as element, cards, manifest };

const manifest: AppManifest = {
  id: 'chat',
  name: 'Chat',
  description: 'Text messages between the members of a workspace, in channels and between two of them.',
  icon: icons.app,
};

/** How many messages a channel loads at a time. */
const PAGE_SIZE = 50;

// Where the width of the conversations' list is kept, on this device.
const LIST_WIDTH_KEY = 'app-desk-chat-list-width';

/** Messages of one author that follow each other within this time are one block, under one name. */
const BLOCK_TIME = 5 * 60 * 1000;

/** How close to its end the list of messages counts as scrolled to it, in pixels. */
const END_DISTANCE = 48;

/** How often the app says that the user has it open, and asks who else has. */
const BEAT_TIME = 60 * 1000;

/** How many members a dialog lists at a time. */
const MEMBERS_PAGE = 50;

/** To how many channels the app listens at most: Supabase Realtime lets a browser have 100 topics by default. */
const MAX_TOPICS = 90;

/** How many people the list of a typed `@` offers at most. */
const MENTION_CHOICES = 8;

/** A mention in a message's text: `<@`, the member's id, `>`. */
const mentionPattern = /<@([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})>/;

/** The id of the list's entry of the user's own space while it has no channel yet. */
const OWN_SPACE = 'own-space';

/** The id of the list's entry "Threads". */
const THREADS = 'threads';

/** How many of the user's threads are loaded at a time. */
const THREADS_PAGE = 30;

/** How many messages a search shows at a time. */
const SEARCH_PAGE = 30;

/** How many people or conversations the search's field offers for a modifier at most. */
const SEARCH_CHOICES = 8;

/** The app's views: those of its rail, and `search`, the messages a search found, which the search's field leads to. */
type View = 'chats' | 'channels' | 'people' | 'search';

/** What the search's field offers while nothing is typed: its modifiers. */
const searchModifiers: readonly SearchChoice[] = [
  { label: 'from:', detail: 'Messages of a person', insert: 'from:' },
  { label: 'in:', detail: 'In a conversation', insert: 'in:' },
  { label: 'on:', detail: 'Of a day, like 2026-12-24', insert: 'on:' },
  { label: 'before:', detail: 'Before a day', insert: 'before:' },
  { label: 'after:', detail: 'After a day', insert: 'after:' },
];

const views: readonly { id: Exclude<View, 'search'>; label: string; icon: string; lead: string }[] = [
  {
    id: 'chats',
    label: 'Chats',
    icon: icons.chats,
    lead: '',
  },
  {
    id: 'channels',
    label: 'Channels',
    icon: icons.public,
    lead: 'The channels of this workspace: the public ones, and the private ones you are in.',
  },
  {
    id: 'people',
    label: 'People',
    icon: icons.members,
    lead: 'The members of this workspace, to write one of them a direct message.',
  },
];

/** A member of the tenant, or a former one, as far as the app has asked for them. */
type Person = {
  id: string;
  name: string;
  email: string;
  /** The URL of their picture; `''`: none. */
  picture: string;
};

/** A person in the table of "People", with whether they have Chat open. */
type PersonRow = Person & { online: boolean };

/** A channel the user reads, with what the app shows of its members. */
type Channel = {
  id: string;
  kind: ChannelKind;
  /** `''` for a direct one. */
  name: string;
  topic: string;
  created_by: string | null;
  /** How many members it has. */
  memberCount: number;
  /** A direct one's other members; none: nobody, as in the user's own space. */
  others: readonly string[];
  /** Up to when the user read it; `null`: the user is not in it. */
  readUntil: string | null;
  /** Whether it is one of the user's favorites, the list's first section. */
  favorite: boolean;
};

/** Where a message is written: below the channel's messages, or in the open thread. */
type WritingPlace = 'channel' | 'thread';

/** The people offered for the `@` the user types: in which field, where its `@` is, and the highlighted one. */
type MentionChoice = { place: WritingPlace; start: number; matches: readonly Person[]; index: number };

/** The replies to a message: how many, and when the last one was written. */
type ThreadSummary = { replies: number; last: string };

/** A thread the user takes part in: its first message, with its channel and its replies. */
/** Something the search's field offers: what it shows, and the text it puts in place of what is being typed. */
type SearchChoice = { label: string; detail: string; insert: string };

/** What the search's field offers now: from where in its text, and which one the keyboard is at (`-1`: none). */
type SearchHelp = { start: number; choices: readonly SearchChoice[]; index: number };

type MyThread = Message & { channelKind: ChannelKind; channelName: string; replies: number; last: string };

/**
 * Chat: a workspace's text messages. Its views: "Chats" (the user's channels and direct messages in a list, the
 * chosen one's messages beside it), "Channels" (the channels to open, join and make) and "People" (the members,
 * to write one of them). New messages arrive by Supabase Realtime, which also tells who has Chat open.
 */
class ChatApp extends LitElement {
  static override properties = {
    host: { attribute: false },
    view: { state: true },
    people: { state: true },
    channels: { state: true },
    unread: { state: true },
    mentioned: { state: true },
    mention: { state: true },
    online: { state: true },
    selected: { state: true },
    messages: { state: true },
    threads: { state: true },
    thread: { state: true },
    replies: { state: true },
    more: { state: true },
    below: { state: true },
    error: { state: true },
    filter: { state: true },
    filterShown: { state: true },
    threadsShown: { state: true },
    myThreads: { state: true },
    moreThreads: { state: true },
    threadFirst: { state: true },
    unknown: { state: true },
    query: { state: true },
    searched: { state: true },
    found: { state: true },
    moreFound: { state: true },
    searching: { state: true },
    searchNote: { state: true },
    searchHelp: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100%;
      container: chat / inline-size;
    }

    /* A path that names nothing: the view stays, not shown, so its elements are kept. */
    ui-app-frame[data-unknown] > :not(ui-status-view, [slot]) {
      display: none;
    }

    /* Not the host: the shell's rule for an app's element comes before the app's own for its host. */
    ui-app-frame {
      height: 100%;
    }

    ui-list-detail {
      height: 100%;
    }

    /* On top of the list: the main action, which fills the row, then a new channel and the filter's switch. */
    .new {
      display: flex;
      align-items: center;
      gap: 1px;
      margin: 0.5rem 0.625rem 0.25rem;
    }

    .write {
      display: block;
      flex: 1 1 auto;
      min-width: 0;
      margin-inline-end: 0.375rem;
    }

    .write::part(button) {
      width: 100%;
      white-space: nowrap;
    }

    /* The search of the messages, in the frame's line: a field, and below it what it offers while typing. */
    .search-box {
      anchor-name: --chat-search;
    }

    .search {
      width: 17rem;
    }

    .search::part(label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .search-icon {
      padding-inline-start: 0.5rem;
      opacity: 0.7;
    }

    .search-icon .icon {
      width: 1.125em;
      height: 1.125em;
    }

    /* In a narrow app only the magnifier, until the field has the focus or a text. */
    @container chat (width < 46rem) {
      .search:not(:focus-within, [data-filled]) {
        width: 2.75rem;
      }
    }

    .search-help {
      position-anchor: --chat-search;
      inset: auto;
      inset-block-start: anchor(bottom);
      inset-inline-end: anchor(end);
      box-sizing: border-box;
      width: max(anchor-size(width), 17rem);
      max-height: 18rem;
      margin: 0.25rem 0 0;
      padding: 0.25rem;
      overflow: auto;
      overscroll-behavior: none;
      border: 1px solid color-mix(in srgb, currentcolor 20%, transparent);
      border-radius: 0.5rem;
      background: Canvas;
      box-shadow: 0 4px 16px rgb(0 0 0 / 0.18);
      color: CanvasText;
      font-size: 0.875rem;
      list-style: none;
      user-select: none;
    }

    .search-help li {
      display: flex;
      align-items: baseline;
      gap: 0.75rem;
      padding: 0.25rem 0.5rem;
      border-radius: 0.375rem;
      cursor: pointer;
    }

    .search-help li[data-active] {
      background: color-mix(in srgb, currentcolor 9%, transparent);
    }

    .search-help b {
      flex: none;
      max-width: 70%;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .search-help span {
      overflow: hidden;
      font-size: 0.8125rem;
      opacity: 0.7;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    /* The messages a search found: the list scrolls, its header stays. */
    .found {
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      gap: 0.25rem;
      min-height: 0;
      overflow: auto;
      overscroll-behavior: none;
    }

    .found .my-thread .what {
      display: -webkit-box;
      overflow: hidden;
      white-space: normal;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 3;
      line-clamp: 3;
    }

    .found mark {
      border-radius: 0.2em;
      background: color-mix(in srgb, var(--ui-color-accent, Highlight) 22%, transparent);
      color: inherit;
      font-weight: 600;
    }

    .found .none {
      margin: 2rem 0;
      text-align: center;
      opacity: 0.7;
    }

    /* The message a search led to, for a moment. */
    .message[data-id][data-found] {
      background: color-mix(in srgb, var(--ui-color-accent, Highlight) 16%, transparent);
    }

    .message {
      transition: background-color 0.6s ease;
    }

    /* Pressed while the filter shows. */
    .filter-switch[aria-pressed='true']::part(button) {
      background: color-mix(in srgb, var(--ui-color-accent, currentcolor) 14%, transparent);
      color: var(--ui-color-accent, currentcolor);
    }

    /* The filter slides open and closed, and fades; closed, it is not there for the keyboard or assistive tech. */
    .filter-box {
      display: grid;
      grid-template-rows: 0fr;
      visibility: hidden;
      opacity: 0;
      transition: grid-template-rows 180ms ease, opacity 180ms ease, visibility 0s 180ms;
    }

    .filter-box[data-shown] {
      grid-template-rows: 1fr;
      visibility: visible;
      opacity: 1;
      transition-delay: 0s;
    }

    .filter-room {
      min-height: 0;
      overflow: hidden;
    }

    @media (prefers-reduced-motion: reduce) {
      .filter-box {
        transition: none;
      }
    }

    /* Only its placeholder names it; the room is the list's entries'. */
    .filter {
      margin: 0.5rem 0.625rem 0.25rem;
    }

    .filter::part(label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .icon {
      display: block;
      flex: none;
      width: 1.1em;
      height: 1.1em;
      background: currentcolor;
      mask: center / contain no-repeat;
    }

    /* A view of a table: its header stays, its rows scroll. */
    .page {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      min-height: 0;
      padding-block-end: 1rem;
    }

    .page ui-page-header {
      padding-block-end: 0;
      border: 0;
    }

    ui-data-table {
      flex: 1 1 0;
      min-height: 0;
    }

    /* The chosen channel, and beside it the thread that is open. */
    .chat {
      display: flex;
      flex: 1 1 0;
      min-width: 0;
      min-height: 0;
      container: chat / inline-size;
    }

    .thread {
      display: flex;
      flex: none;
      flex-direction: column;
      width: 23rem;
      min-height: 0;
      margin-inline-start: 1rem;
      padding-inline-start: 1rem;
      border-inline-start: 1px solid color-mix(in srgb, currentcolor 15%, transparent);
    }

    /* Too narrow for both: the thread in the channel's place. */
    @container chat (width < 44rem) {
      .chat[data-thread] .conversation {
        display: none;
      }

      .thread {
        flex: 1 1 0;
        width: auto;
        margin: 0;
        padding: 0;
        border: 0;
      }
    }

    /* A phone: the frame's header names the channel and leads back, so the headers here are one short line. */
    @container chat (width < 30rem) {
      .chat ui-page-header {
        padding-block-end: 0.25rem;
      }

      .chat ui-page-header::part(subheading) {
        display: none;
      }

      /* The frame's header names the channel already. */
      .conversation ui-page-header::part(heading) {
        display: none;
      }

      .conversation-head > ui-avatar {
        display: none;
      }
    }

    /* The way back from a conversation is the frame's breadcrumb. */
    ui-list-detail::part(back) {
      display: none;
    }

    /* The chosen channel: its header and what is written below stay, its messages scroll. */
    .conversation {
      position: relative;
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }

    ui-page-header {
      padding-block-end: 0.75rem;
      border-block-end: 1px solid color-mix(in srgb, currentcolor 15%, transparent);
    }

    /* A channel's header: its avatar before its name and its lead, on the header's line. */
    .conversation-head {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      border-block-end: 1px solid color-mix(in srgb, currentcolor 15%, transparent);

      & > ui-page-header {
        flex: 1 1 0;
        min-width: 0;
        border: 0;
      }
    }

    .messages {
      flex: 1 1 0;
      min-height: 0;
      overflow: auto;
      overscroll-behavior: none;
      padding-block: 0.75rem;
      font-size: 0.875rem;
      line-height: 1.45;
    }

    .earlier {
      display: flex;
      justify-content: center;
      padding-block-end: 0.5rem;
    }

    .hint {
      margin: 2rem 0;
      text-align: center;
      opacity: 0.65;
    }

    /* A line with a text in its middle: a new day, the first unread message. */
    .divider {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-block: 0.75rem 0.5rem;
      font-size: 0.75rem;
      font-weight: 600;
      user-select: none;
    }

    .divider::before,
    .divider::after {
      flex: 1;
      height: 1px;
      background: color-mix(in srgb, currentcolor 15%, transparent);
      content: '';
    }

    .divider span {
      opacity: 0.65;
    }

    .divider[data-kind='unread'] {
      color: light-dark(#c0392b, #ff8a7a);
    }

    .divider[data-kind='unread'] span {
      opacity: 1;
    }

    .message {
      position: relative;
      display: grid;
      grid-template-columns: 2.25rem minmax(0, 1fr);
      column-gap: 0.75rem;
      padding: 0.125rem 4.5rem 0.125rem 0.5rem;
      border-radius: 0.375rem;
    }

    .message[data-first] {
      margin-block-start: 0.5rem;
    }

    .message:hover,
    .message:focus-within {
      background: color-mix(in srgb, currentcolor 5%, transparent);
    }

    .by {
      display: flex;
      align-items: baseline;
      gap: 0.5rem;
    }

    .by b {
      font-weight: 600;
    }

    /* "Threads": a row per thread, the whole a button. */
    .my-threads {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .my-threads .none {
      margin: 2rem 0;
      text-align: center;
      opacity: 0.7;
    }

    .my-thread {
      display: flex;
      flex: none;
      flex-direction: column;
      gap: 0.125rem;
      padding: 0.5rem 0.75rem;
      border: 0;
      border-radius: 0.375rem;
      background: none;
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }

    .my-thread:hover {
      background: color-mix(in srgb, currentcolor 6%, transparent);
    }

    .my-thread:focus-visible {
      outline: 2px solid var(--ui-color-accent, currentcolor);
      outline-offset: -2px;
    }

    .my-thread .where {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      font-size: 0.75rem;
      opacity: 0.8;
    }

    .my-thread .where .icon {
      width: 0.9em;
      height: 0.9em;
    }

    .my-thread .where b {
      color: var(--ui-color-accent, inherit);
    }

    .my-thread .what {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .time {
      font-size: 0.75rem;
      white-space: nowrap;
      opacity: 0.6;
    }

    /* The time of a message that goes on a block, in the pictures' column: only while the pointer is on it. */
    .message > .time {
      align-self: baseline;
      visibility: hidden;
      font-size: 0.6875rem;
      text-align: end;
    }

    .message:hover > .time,
    .message:focus-within > .time {
      visibility: visible;
    }

    .body {
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    .edited {
      font-size: 0.75rem;
      opacity: 0.6;
    }

    /* Somebody named in a message; the user themselves stands out, and so does the message. */
    .mention {
      padding-inline: 0.2em;
      border-radius: 0.25em;
      background: color-mix(in srgb, var(--ui-color-accent, currentcolor) 14%, transparent);
      color: var(--ui-color-accent, inherit);
      font-weight: 500;
    }

    .mention[data-me] {
      background: light-dark(#ffe9a8, #6b5310);
      color: inherit;
    }

    .message[data-mentioned] {
      background: light-dark(#fff8e1, #3a3014);
    }

    .deleted {
      font-style: italic;
      opacity: 0.6;
    }

    /* The replies to a message: their number leads to the thread. */
    .replies {
      display: flex;
      align-items: baseline;
      gap: 0.5rem;
      margin-block-start: 0.125rem;
    }

    .replies b {
      color: light-dark(#c0392b, #ff8a7a);
      font-size: 0.75rem;
      font-weight: 600;
    }

    /* What to do with a message: at its end, while the pointer or the focus is on it. */
    .actions {
      position: absolute;
      inset-block-start: 0;
      inset-inline-end: 0.25rem;
      display: flex;
      opacity: 0;
    }

    .message:hover .actions,
    .message:focus-within .actions {
      opacity: 1;
    }

    /* Without a pointer that rests on a row: a tap on a message opens its menu. */
    @media (hover: none) {
      .actions {
        display: none;
      }
    }

    /* Over the messages' end, while newer ones are out of sight. */
    .below {
      position: absolute;
      inset-block-end: 4.5rem;
      inset-inline: 0;
      display: flex;
      justify-content: center;
      pointer-events: none;
    }

    .below ui-button {
      border-radius: 1rem;
      background: Canvas;
      box-shadow: 0 2px 8px rgb(0 0 0 / 0.2);
      pointer-events: auto;
    }

    .composer {
      position: relative;
      display: flex;
      align-items: end;
      gap: 0.5rem;
      padding-block: 0.5rem 1rem;
    }

    .composer ui-textarea-field {
      flex: 1 1 0;
      min-width: 0;
    }

    /* A touch screen: the button to send is as large as the field is high. */
    @media (pointer: coarse) {
      .composer ui-button::part(button) {
        min-width: 2.75rem;
        min-height: 2.75rem;
      }
    }

    /* The field's label is only for assistive tech: the placeholder says what to write. */
    .composer ui-textarea-field::part(label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    /* The people to mention, over the field the @ is typed in. */
    .mentions {
      position: absolute;
      inset-block-end: calc(100% - 0.25rem);
      inset-inline-start: 0;
      z-index: 1;
      min-width: 15rem;
      max-width: 100%;
      max-height: 16rem;
      margin: 0;
      padding: 0.25rem;
      overflow: auto;
      overscroll-behavior: none;
      border: 1px solid color-mix(in srgb, currentcolor 20%, transparent);
      border-radius: 0.5rem;
      background: Canvas;
      box-shadow: 0 4px 16px rgb(0 0 0 / 0.18);
      font-size: 0.875rem;
      list-style: none;
      user-select: none;
    }

    .mentions li {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.25rem 0.5rem;
      border-radius: 0.375rem;
      cursor: pointer;
    }

    .mentions li[data-active] {
      background: color-mix(in srgb, currentcolor 9%, transparent);
    }

    .join {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding-block: 0.75rem 1rem;
      border-block-start: 1px solid color-mix(in srgb, currentcolor 15%, transparent);
      font-size: 0.875rem;
    }
  `;

  /** Set by the shell before the element is connected. */
  declare host: AppHost | null;
  declare view: View;
  /** The people the app has asked for so far (who wrote, who is mentioned, who was found), by their ids. */
  declare people: ReadonlyMap<string, Person>;
  /** The channels the user is in, and a public one that is shown without being in it. */
  declare channels: readonly Channel[];
  /** The numbers of unread messages, by the channels' ids. */
  declare unread: ReadonlyMap<string, number>;
  /** The ids of the channels with unread messages that mention the user. */
  declare mentioned: ReadonlySet<string>;
  /** The people offered for the `@` being typed; `null`: none. */
  declare mention: MentionChoice | null;
  /** Of the people asked for, the ids of those who had Chat open then. */
  declare online: ReadonlySet<string>;
  /** The id of the channel that "Chats" shows; `''`: none. */
  declare selected: string;
  /** The shown channel's messages, the oldest first. */
  declare messages: readonly Message[];
  /** The replies to the shown channel's messages, by the first messages' ids; none for a message without any. */
  declare threads: ReadonlyMap<string, ThreadSummary>;
  /** The id of the message whose thread is open; `''`: none. */
  declare thread: string;
  /** The open thread's replies, the oldest first. */
  declare replies: readonly Message[];
  /** Whether the shown channel has messages before those. */
  declare more: boolean;
  /** Whether a message arrived below what is in sight. */
  declare below: boolean;
  declare error: string;
  /** What is typed into the list's filter. */
  declare filter: string;
  /** Whether the list's filter shows: only on the user's demand. */
  declare filterShown: boolean;
  /** Whether "Threads" shows in place of a channel. */
  declare threadsShown: boolean;
  /** The threads the user takes part in, the one answered last first. */
  declare myThreads: readonly MyThread[];
  /** Whether there are more of them to load. */
  declare moreThreads: boolean;
  /** The open thread's first message where it is not among the channel's loaded ones. */
  declare threadFirst: Message | null;
  /** The route's path names nothing the user may read. */
  declare unknown: boolean;
  /** What the search's field has. */
  declare query: string;
  /** The search whose messages the view `search` shows, as it was typed. */
  declare searched: string;
  /** The messages it found, the newest first. */
  declare found: readonly FoundMessage[];
  /** Whether there are more of them to load. */
  declare moreFound: boolean;
  declare searching: boolean;
  /** Why a search finds nothing though it could (a conversation it names is not known); `''`: no reason. */
  declare searchNote: string;
  /** What the search's field offers; `null`: nothing. */
  declare searchHelp: SearchHelp | null;

  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  /** The tables of "Channels" and "People". */
  readonly #channelsTable = this.#tableOfChannels();
  readonly #peopleTable = this.#tableOfPeople();

  /** The topics of Supabase Realtime the app listens to, by the channels' ids: a channel's messages and changes. */
  readonly #topics = new Map<string, () => void>();
  /** The user's own topic: a channel they were put into or are no longer in. */
  #ownTopic: (() => void) | undefined;
  /** The timer that waits for the topics of a moment before what they missed is asked for. */
  #catchingUp: ReturnType<typeof setTimeout> | undefined;
  /** Whether the first topics listen: from then on a topic that starts to listen has something to catch up. */
  #started = false;
  /** The timer of the heartbeat. */
  #beat: ReturnType<typeof setInterval> | undefined;
  /** The ids of the people asked for, also while the answer is on its way. */
  readonly #asked = new Set<string>();
  /** Counts the searches for a typed `@`: only the last one's answer shows. */
  #mentionSearch = 0;
  /** Whether the messages follow their end: while the user reads the newest ones. */
  #follow = true;
  /** How far from its end the list was scrolled before earlier messages were put on top; `null`: nothing to keep. */
  #keptFromEnd: number | null = null;
  /** Up to when the user had read the shown channel when it was opened: the unread ones follow a line. */
  #unreadAfter: string | null = null;
  /** The ids of the people chosen for an `@`, by their names: a written `@Name` of them is sent as a mention. */
  readonly #picked = new Map<string, string>();
  /** The groups of the list of "Chats"; both show without entries too. The ways to new ones are on top of the list. */
  readonly #sections: readonly ListDetailGroup[] = [{ name: 'Channels' }, { name: 'Direct messages' }];
  /** The same, below the user's favorites. */
  readonly #sectionsWithFavorites: readonly ListDetailGroup[] = [{ name: 'Favorites' }, ...this.#sections];
  /** What was typed and not sent, by the channels' ids. */
  readonly #drafts = new Map<string, string>();
  /** The menus of the user's own messages, by the messages' ids: the same list from render to render. */
  readonly #menus = new Map<string, MenuEntry[]>();
  /** The messages' context menus, by where a message shows and its id. */
  readonly #contextMenus = new Map<string, MenuEntry[]>();

  constructor() {
    super();

    this.host = null;
    this.view = 'chats';
    this.people = new Map();
    this.channels = [];
    this.unread = new Map();
    this.mentioned = new Set();
    this.mention = null;
    this.online = new Set();
    this.selected = '';
    this.messages = [];
    this.threads = new Map();
    this.thread = '';
    this.replies = [];
    this.more = false;
    this.below = false;
    this.error = '';
    this.filter = '';
    this.filterShown = false;
    this.query = '';
    this.searched = '';
    this.found = [];
    this.moreFound = false;
    this.searching = false;
    this.searchNote = '';
    this.searchHelp = null;
    this.threadsShown = false;
    this.myThreads = [];
    this.moreThreads = false;
    this.threadFirst = null;
    this.unknown = false;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#endRoute = this.host?.route.onChange(() => void this.#followRoute());
    document.addEventListener('visibilitychange', this.#visibilityChanged);
    this.#sight.observe(this);
    void this.#start();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('visibilitychange', this.#visibilityChanged);
    this.#sight.disconnect();
    this.#endRoute?.();
    this.#endRoute = undefined;
    this.#routed = false;
    this.#ready = false;

    clearInterval(this.#beat);
    clearTimeout(this.#catchingUp);
    this.#started = false;

    for (const stop of [...this.#topics.values(), ...(this.#ownTopic ? [this.#ownTopic] : [])]) {
      stop();
    }

    this.#topics.clear();
    this.#ownTopic = undefined;

    // No longer there for the others, at once.
    void this.#chat?.then((chat) => chat.beat(false)).catch(() => undefined);
    this.#chat = undefined;
  }

  /** The user. */
  get #place() {
    if (!this.host) {
      throw new Error('The app has no host.');
    }

    return { me: this.host.user.id, user: this.host.user };
  }

  /** The tenant's chat on the backend the app runs on, the same while the app is connected: it holds what listens. */
  #chat: Promise<ChatPort> | undefined;

  #port(): Promise<ChatPort> {
    if (!this.host) {
      throw new Error('The app has no host.');
    }

    return (this.#chat ??= chatOf(this.host));
  }

  get #channel(): Channel | undefined {
    return this.channels.find(({ id }) => id === this.selected);
  }

  // What is shown

  override render() {
    if (this.error) {
      return html`<ui-status-view kind="error" message=${this.error}></ui-status-view>`;
    }

    const view = views.find(({ id }) => id === this.view) ?? views[0]!;
    const searching = this.view === 'search';
    const unread = [...this.unread.values()].reduce((sum, count) => sum + count, 0);

    const modules = views.map(({ id, label, icon }) =>
      // The rail's icons have no badges: what is unread shows as a dot in the icon, its number in the name.
      id === 'chats' && unread > 0
        ? { id, label: `${label} · ${unread} unread`, icon: icons.unread, href: `#view:${id}` }
        : { id, label, icon, href: `#view:${id}` }
    );

    return html`
      <ui-app-frame
        nav="rail"
        heading="Chat"
        home-href="#view:chats"
        active=${searching ? '' : view.id}
        .modules=${modules}
        .crumbs=${searching ? [{ label: 'Search' }] : this.#crumbs(view)}
        ?closable=${this.host?.close !== undefined}
        @close=${() => this.host?.close?.()}
        @navigate=${this.#navigate}
        ?data-unknown=${this.unknown}
      >
        <span slot="icon" class="icon" style=${`mask-image: ${icons.app}`}></span>
        ${this.#searchField()}

        <!-- Each view's elements are kept while another shows: a table's controller serves one table. -->
        ${cache(searching ? this.#results() : view.id === 'chats' ? this.#chats() : this.#page(view))}
        ${this.unknown ? html`<ui-status-view kind="not-found"></ui-status-view>` : nothing}
      </ui-app-frame>
    `;
  }

  /** The way to what is shown: the view, in "Chats" then the channel. */
  #crumbs(view: (typeof views)[number]): AppFrameCrumb[] {
    const channel = view.id === 'chats' ? this.#channel : undefined;

    if (view.id === 'chats' && this.threadsShown) {
      return [{ label: view.label, href: `#view:${view.id}` }, { label: 'Threads' }];
    }

    return channel
      ? [{ label: view.label, href: `#view:${view.id}` }, { label: this.#nameOf(channel) }]
      : [{ label: view.label }];
  }

  // The route

  #endRoute: (() => void) | undefined;
  /** Whether the app took the place of the path it was opened with: before that, the route is not written. */
  #routed = false;
  /** Whether the user's channels are there: before that, no path is followed. */
  #ready = false;
  /** How many paths are being followed: what changes meanwhile is on the way there, no place to write. */
  #following = 0;

  // The place (the view, the conversation, its thread) is the app's state, and the route follows it: whatever
  // changes the place needs to know nothing of paths.
  override willUpdate(changed: Map<string, unknown>) {
    const moved = ['view', 'selected', 'thread', 'threadsShown', 'searched'].some((key) => changed.has(key));

    // A path that led nowhere says so until the user goes elsewhere.
    if (this.unknown && !changed.has('unknown') && moved && this.#following === 0) {
      this.unknown = false;
    }

    this.#writeRoute();
  }

  /**
   * The place as the app's part of the URL: `channels`, `people`, `threads` (the user's threads),
   * `search/<what was typed>`, `channel/<id>` and `channel/<id>/thread/<its first message's id>`; `''`: the list of the conversations where
   * it shows alone, else the conversation the app chooses.
   */
  #routePath(): string {
    if (this.view === 'search') {
      return `search/${encodeURIComponent(this.searched)}`;
    }

    if (this.view !== 'chats') {
      return this.view;
    }

    if (this.threadsShown) {
      return 'threads';
    }

    return this.selected === ''
      ? ''
      : `channel/${this.selected}${this.thread === '' ? '' : `/thread/${this.thread}`}`;
  }

  #writeRoute(replace = false) {
    const route = this.host?.route;

    if (route && this.#routed && this.#following === 0 && !this.unknown) {
      // The conversation the app chose for its start is no step of the user's: Back does not lead to it again.
      route.navigate(this.#routePath(), { replace: replace || (route.path === '' && !this.#narrow) });
    }
  }

  /** Takes the place of the route's path; one that names nothing the user may read is unknown. */
  async #followRoute() {
    if (!this.#ready) {
      return;
    }

    const path = this.host?.route.path ?? '';
    const [first = '', id = '', part = '', thread = '', ...more] = path.split('/');

    this.#following++;

    try {
      const view = id === '' ? views.find((candidate) => candidate.id === first && first !== 'chats')?.id : undefined;
      let known = true;

      if (view !== undefined) {
        this.#show(view);
      } else if (first === 'search' && id !== '' && part === '') {
        // A path that is no text names nothing.
        const typed = URL.canParse(`https://x/${id}`) ? decodeURIComponent(id) : '';

        known = typed.trim() !== '';

        if (known && (this.view !== 'search' || this.searched !== typed.trim())) {
          await this.#search(typed);
        }
      } else if (path === '') {
        this.#show('chats');

        // The list alone, where a conversation would take its place.
        if (this.#narrow && (this.selected !== '' || this.threadsShown)) {
          this.#toList();
        }
      } else if (path === 'threads') {
        this.#show('chats');

        if (!this.threadsShown) {
          await this.#showThreads();
        }
      } else if (
        first === 'channel' && id !== '' && more.length === 0 && (part === '' || (part === 'thread' && thread !== ''))
      ) {
        this.#show('chats');

        if (this.selected !== id || this.threadsShown) {
          await this.#open(id);
        }

        // The user went on meanwhile.
        if (this.host?.route.path !== path) {
          return;
        }

        known = this.#channel !== undefined;

        if (!known) {
          this.selected = '';
        } else if (thread !== this.thread) {
          // Only a thread whose first message is among the loaded ones.
          if (thread !== '' && this.messages.some((message) => message.id === thread)) {
            await this.#openThread(thread);
          } else if (this.thread !== '') {
            this.#closeThread();
          }
        }
      } else {
        known = false;
      }

      this.unknown = !known;
    } finally {
      this.#following--;
    }

    // What the path led to, where it was not all it named (a thread that is not there).
    this.#routed = true;
    this.#writeRoute(true);
  }

  /** The frame's modules, its crumbs and "Home": the app's own places. */
  readonly #navigate = (event: CustomEvent<AppFrameNavigateDetail>) => {
    const { href } = event.detail;

    event.preventDefault();
    event.stopPropagation();

    if (href === '#view:chats' && this.view === 'chats' && this.#narrow) {
      this.#back();
    } else if (href.startsWith('#view:')) {
      this.#show(views.find(({ id }) => id === href.slice('#view:'.length))?.id ?? 'chats');
    }
  };

  /** Whether the list and a conversation show one at a time (the list's own rule: narrower than 45em). */
  get #narrow() {
    const list = this.renderRoot.querySelector('ui-list-detail');

    const width = list?.getBoundingClientRect().width ?? 0;

    // Not laid out (the shell shows another app, or this one is starting): not narrow.
    return list !== null && width > 0 && width / (Number.parseFloat(getComputedStyle(list).fontSize) || 16) < 45;
  }

  /** A step back in a narrow place: out of the thread, else to the list. */
  #back() {
    if (this.#first !== undefined && !this.threadsShown) {
      this.#closeThread();
    } else {
      this.#toList();
    }
  }

  /** The list alone, in a narrow place. */
  #toList() {
    this.#keepDraft();
    this.selected = '';
    this.messages = [];
    this.threadsShown = false;
  }

  // The search of the messages

  /** The search's field, in the frame's line, with what it offers below it. */
  #searchField() {
    const help = this.searchHelp;

    return html`
      <div slot="end" class="search-box">
        <ui-text-field
          class="search"
          label="Search messages"
          placeholder="Search messages…"
          clearable
          ?data-filled=${this.query !== ''}
          .value=${this.query}
          @input=${this.#searchTyped}
          @keydown=${this.#searchKey}
          @click=${() => this.#lookForSearchHelp()}
          @focusin=${() => this.#lookForSearchHelp()}
          @focusout=${this.#closeSearchHelp}
        >
          <span slot="start" class="search-icon">
            <span class="icon" style=${`mask-image: ${icons.search}`}></span>
          </span>
        </ui-text-field>
        ${
      help
        ? html`
            <ul class="search-help" popover="manual" role="listbox" aria-label="What to search for">
              ${
          help.choices.map((choice, index) =>
            html`
              <li
                role="option"
                aria-selected=${index === help.index}
                ?data-active=${index === help.index}
                @pointerdown=${(event: Event) => event.preventDefault()}
                @pointermove=${() => this.searchHelp = { ...help, index }}
                @click=${() => this.#chooseSearchHelp(choice)}
              >
                <b>${choice.label}</b><span>${choice.detail}</span>
              </li>
            `
          )
        }
            </ul>
          `
        : nothing
    }
      </div>
    `;
  }

  get #searchInput() {
    return this.renderRoot.querySelector<TextFieldElement>('.search');
  }

  readonly #searchTyped = (event: Event) => {
    this.query = (event.currentTarget as TextFieldElement).value;
    this.#lookForSearchHelp();
  };

  #helpSearch = 0;

  /**
   * What the field offers for what is being typed: its modifiers while it is empty, the user's conversations for
   * an `in:`, the tenant's members for a `from:`; else nothing.
   */
  #lookForSearchHelp() {
    const field = this.#searchInput;
    const search = ++this.#helpSearch;

    if (!field) {
      return;
    }

    const text = field.value;
    const caret = field.selectionStart ?? text.length;
    const token = tokenAt(text, caret);

    if (text.trim() === '') {
      this.searchHelp = { start: caret, choices: searchModifiers, index: -1 };
    } else if (token?.key === 'in') {
      const typed = token.value.replace(/^@/, '').toLowerCase();

      const choices = this.#mine
        .map((channel) => ({ channel, name: this.#nameOf(channel) }))
        .filter(({ name }) => name.toLowerCase().includes(typed))
        .slice(0, SEARCH_CHOICES)
        .map(({ channel, name }) => ({
          label: name,
          detail: channel.kind === 'direct' ? 'Direct message' : 'Channel',
          insert: `in:${quoted(name)} `,
        }));

      this.searchHelp = choices.length > 0 ? { start: token.start, choices, index: -1 } : null;
    } else if (token?.key === 'from') {
      void this.#port()
        .then((port) =>
          port.findMembers({ search: token.value, withMe: true, sort: 'match', skip: 0, take: SEARCH_CHOICES })
        )
        .then(
          ({ rows }) => {
            // The user typed on, or left the field, meanwhile.
            if (search !== this.#helpSearch) {
              return;
            }

            const choices = this.#known(rows).map(({ name, email }) => ({
              label: name,
              detail: email,
              insert: `from:${quoted(name)} `,
            }));

            this.searchHelp = choices.length > 0 ? { start: token.start, choices, index: -1 } : null;
          },
          (error: unknown) => console.error('The people could not be found.', error),
        );
    } else {
      this.searchHelp = null;
    }
  }

  readonly #closeSearchHelp = () => {
    this.#helpSearch++;
    this.searchHelp = null;
  };

  /** Puts what was offered in place of what is being typed, and offers what follows it. */
  #chooseSearchHelp(choice: SearchChoice) {
    const field = this.#searchInput;
    const help = this.searchHelp;

    if (!field || !help) {
      return;
    }

    const caret = field.selectionStart ?? field.value.length;
    const end = help.start + choice.insert.length;

    field.value = field.value.slice(0, help.start) + choice.insert + field.value.slice(caret);
    field.setSelectionRange(end, end);
    field.focus();
    this.query = field.value;
    this.#lookForSearchHelp();
  }

  /** The field's keys: the arrows move through what is offered, Enter or Tab take it; else Enter searches. */
  readonly #searchKey = (event: KeyboardEvent) => {
    const help = this.searchHelp;
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;

    if (help && step !== 0) {
      event.preventDefault();

      const count = help.choices.length;

      this.searchHelp = { ...help, index: (help.index + step + (help.index < 0 && step < 0 ? 1 : 0) + count) % count };
    } else if (help && help.index >= 0 && (event.key === 'Enter' || event.key === 'Tab')) {
      event.preventDefault();
      this.#chooseSearchHelp(help.choices[help.index]!);
    } else if (help && event.key === 'Escape') {
      event.preventDefault();
      this.#closeSearchHelp();
    } else if (event.key === 'Enter' && this.query.trim() !== '') {
      event.preventDefault();
      void this.#search(this.query);
    }
  };

  /** The channels a search's `in:` names: of the user's, the one of that name, else those whose name has it. */
  #channelsNamed(name: string): Channel[] {
    const wanted = name.toLowerCase();
    const named = this.#mine.map((channel) => ({ channel, name: this.#nameOf(channel).toLowerCase() }));
    const exact = named.filter((one) => one.name === wanted);

    return (exact.length > 0 ? exact : named.filter((one) => one.name.includes(wanted))).map(({ channel }) => channel);
  }

  /**
   * Searches the messages for what was typed and shows what was found, in the view `search`; with `further`, the
   * next messages after those shown.
   */
  async #search(typed: string, further = false) {
    const text = typed.trim();
    const parsed = parseSearch(text);
    const zone = this.host?.timeZone ?? 'UTC';

    // A day's start in the user's time zone, as a moment.
    const startOf = (day: string, days = 0) =>
      Temporal.PlainDate.from(day).add({ days }).toZonedDateTime(zone).toInstant().toString();

    const unknown = parsed.in.filter((name) => this.#channelsNamed(name).length === 0);
    const channels = parsed.in.length === 0
      ? null
      : parsed.in.flatMap((name) => this.#channelsNamed(name)).map(({ id }) => id);
    const after = parsed.on ? startOf(parsed.on) : parsed.after ? startOf(parsed.after, 1) : undefined;
    const before = parsed.on ? startOf(parsed.on, 1) : parsed.before ? startOf(parsed.before) : undefined;
    const asksNothing = parsed.terms.length + parsed.from.length === 0 && channels === null && !after && !before;

    this.#closeSearchHelp();
    this.#show('search');
    this.query = text;
    this.searched = text;
    this.searching = true;

    if (!further) {
      this.found = [];
      this.moreFound = false;
    }

    this.searchNote = unknown.length > 0
      ? `None of your conversations is named "${unknown.join('", "')}".`
      : asksNothing
      ? 'Type a word, or one of from:, in:, on:, before: and after:.'
      : '';

    await this.#attempt(async () => {
      const skip = further ? this.found.length : 0;

      const rows = asksNothing || channels?.length === 0 ? [] : await (await this.#port()).search(
        {
          terms: parsed.terms,
          authors: parsed.from,
          channels,
          ...(after === undefined ? {} : { after }),
          ...(before === undefined ? {} : { before }),
        },
        { skip, take: SEARCH_PAGE + 1 },
      );

      await this.#needPeopleOf(rows);

      // The user searched for something else meanwhile.
      if (this.searched === text) {
        const known = new Set(further ? this.found.map(({ id }) => id) : []);

        this.found = [...(further ? this.found : []), ...rows.slice(0, SEARCH_PAGE).filter(({ id }) => !known.has(id))];
        this.moreFound = rows.length > SEARCH_PAGE;
      }
    });

    if (this.searched === text) {
      this.searching = false;
    }
  }

  /** The messages a search found, each leading to its place. */
  #results() {
    const { terms } = parseSearch(this.searched);
    const count = this.found.length;

    const lead = this.searching && count === 0
      ? 'Searching…'
      : `${count === 1 ? '1 message' : `${count}${this.moreFound ? '+' : ''} messages`} for "${this.searched}"`;

    return html`
      <div class="page">
        <ui-page-header heading="Search" subheading=${lead}></ui-page-header>
        <div class="found">
          ${
      this.searchNote !== ''
        ? html`<p class="none">${this.searchNote}</p>`
        : count === 0 && !this.searching
        ? html`<p class="none">No message fits.</p>`
        : nothing
    }
          ${
      repeat(this.found, ({ id }) => id, (message) => {
        const channel = this.channels.find(({ id }) => id === message.channel);
        const author = message.author === null ? undefined : this.people.get(message.author);
        const kind = message.channel_kind === 'direct' ? 'online' : message.channel_kind;

        return html`
          <button type="button" class="my-thread" @click=${() => void this.#openFound(message)}>
            <span class="where">
              <span class="icon" style=${`mask-image: ${icons[kind]}`}></span>
              ${channel ? this.#nameOf(channel) : message.channel_name || 'Direct message'}
              ${message.parent === null ? nothing : ' · in a thread'}
            </span>
            <span class="what">
              <b>${author?.name ?? 'Somebody'}:</b>
              ${
          markedParts(this.#written(message.body), terms).map(({ text, marked }) =>
            marked ? html`<mark>${text}</mark>` : text
          )
        }
            </span>
            <span class="time">${this.#whenOf(message.created_at)}</span>
          </button>
        `;
      })
    }
          ${
      this.moreFound
        ? html`
            <div class="earlier">
              <ui-button type="button" variant="link" @click=${() => void this.#search(this.searched, true)}>
                Show more messages
              </ui-button>
            </div>
          `
        : nothing
    }
        </div>
      </div>
    `;
  }

  /**
   * Opens a found message's place: its channel, and the message there, marked for a moment. A reply, and a
   * message that is not among the channel's loaded ones, in its thread beside the channel.
   */
  async #openFound(found: FoundMessage) {
    const { channel_kind: _kind, channel_name: _name, ...message } = found;

    this.#show('chats');
    await this.#open(message.channel);

    if (this.selected !== message.channel) {
      return;
    }

    const loaded = (id: string) => this.messages.find((candidate) => candidate.id === id);

    if (message.parent === null && loaded(message.id)) {
      // Not at the channel's end then.
      this.#follow = false;
    } else {
      const first = message.parent === null
        ? message
        : loaded(message.parent) ?? await (await this.#port()).message(message.parent).catch(() => null);

      if (!first || this.selected !== message.channel) {
        return;
      }

      this.threadFirst = first;
      await this.#openThread(first.id);
    }

    await this.updateComplete;

    const shown = this.renderRoot.querySelector<HTMLElement>(`.message[data-id="${CSS.escape(message.id)}"]`);

    shown?.scrollIntoView({ block: 'center' });
    shown?.toggleAttribute('data-found', true);
    setTimeout(() => shown?.removeAttribute('data-found'), 2500);
  }

  /** Another view; what was typed in "Chats" is kept. */
  #show(view: View) {
    if (view !== this.view) {
      this.#keepDraft();
      this.view = view;
    }
  }

  #chats() {
    const channel = this.#channel;

    const filtered = this.filter.trim() !== '';
    const items = this.#items();
    // The favorites first: an unnamed section is at its first entry's place.
    const found = filtered
      ? items
        .filter(({ label }) => matches(label, this.filter))
        .sort((one, other) => Number(other.group === 'Favorites') - Number(one.group === 'Favorites'))
      : items;

    return html`
      <ui-list-detail
        exportparts="list: desk-sidebar, divider: desk-sidebar-line"
        label="Conversations"
        list-width=${this.#listWidth}
        resizable
        @resize=${this.#listResized}
        .items=${found}
        .groups=${
      // A filtered list has only the sections with a match: none is named, so none shows empty.
      filtered
        ? noSections
        : this.channels.some(({ favorite }) => favorite)
        ? this.#sectionsWithFavorites
        : this.#sections}
        selected=${this.threadsShown ? THREADS : channel?.id ?? ''}
        @select=${this.#chosen}
      >
        <div slot="top" class="new">
          <ui-button class="write" type="button" variant="primary" @click=${() => void this.#newDirect()}>
            <span class="icon" style=${`mask-image: ${icons.write}`}></span>
            New message
          </ui-button>
          <ui-tooltip text="New channel">
            <ui-button type="button" variant="subtle" aria-label="New channel" @click=${this.#newChannel}>
              <span class="icon" style=${`mask-image: ${icons.add}`}></span>
            </ui-button>
          </ui-tooltip>
          <ui-tooltip text="Filter conversations">
            <ui-button
              class="filter-switch"
              type="button"
              variant="subtle"
              aria-label="Filter conversations"
              aria-pressed=${this.filterShown ? 'true' : 'false'}
              @click=${() => void this.#showFilter(!this.filterShown)}
            >
              <span class="icon" style=${`mask-image: ${icons.filter}`}></span>
            </ui-button>
          </ui-tooltip>
        </div>
        <div slot="top" class="filter-box" ?data-shown=${this.filterShown}>
          <div class="filter-room">
            <ui-text-field
              class="filter"
              label="Filter conversations"
              placeholder="Filter…"
              clearable
              .value=${this.filter}
              @input=${(event: Event) => {
      this.filter = (event.currentTarget as TextFieldElement).value;
    }}
              @keydown=${(event: KeyboardEvent) => this.#filterKey(event, found)}
            ></ui-text-field>
          </div>
        </div>
        <ui-status-view
          slot="empty"
          kind="empty"
          heading=${this.#mine.length === 0 ? 'No conversations yet' : 'No conversation chosen'}
          message=${
      this.#mine.length === 0
        ? 'Join a channel of this workspace, or write somebody under "People".'
        : 'Choose a channel or a person from the list.'
    }
          action-label=${this.#mine.length === 0 ? 'Show channels' : ''}
          @action=${() => this.#show('channels')}
        ></ui-status-view>

        ${
      this.threadsShown
        ? this.#threads()
        : channel
        ? html`
            <div class="chat" ?data-thread=${this.#first !== undefined}>
              ${this.#conversation(channel)} ${this.#thread(channel)}
            </div>
          `
        : nothing
    }
      </ui-list-detail>
    `;
  }

  /** The view "Channels" or "People": a table. */
  #page(view: (typeof views)[number]) {
    return html`
      <div class="page">
        <ui-page-header heading=${view.label} subheading=${view.lead}>
          ${
      view.id === 'channels'
        ? html`
            <ui-button slot="actions" type="button" variant="primary" @click=${this.#newChannel}>
              <span class="icon" style=${`mask-image: ${icons.add}`}></span>
              New channel
            </ui-button>
          `
        : nothing
    }
        </ui-page-header>
        <ui-data-table
          .controller=${view.id === 'channels' ? this.#channelsTable : this.#peopleTable}
          searchable
          density="compact"
          row-action-look="icon"
        ></ui-data-table>
      </div>
    `;
  }

  /** A page of the channels with a name, for "Channels": a click on a name, or a double click on its row, opens one. */
  #tableOfChannels(): TableController<Channel> {
    const joined = (channel: Channel) => channel.readUntil !== null;

    return createDataTableController<Channel>({
      source: async (query) => {
        const { rows, total } = await (await this.#port()).findChannels({
          search: query.search,
          sort: channelSorts[query.sort?.key ?? ''] ?? 'name',
          descending: query.sort?.direction === 'desc',
          ...pagingOf(query),
        });

        return { rows: rows.map(channelOf), total };
      },
      rowKey: 'id',
      columns: [
        {
          key: 'name',
          header: 'Name',
          width: 3,
          sortable: true,
          render: (channel) => linkOf(channel.name, () => void this.#showChannel(channel)),
        },
        {
          key: 'topic',
          header: 'Topic',
          width: 5,
          hideable: true,
          render: (channel) => channel.topic,
        },
        {
          key: 'kind',
          header: 'Kind',
          width: 2,
          sortable: true,
          render: (channel) => (channel.kind === 'private' ? 'Private' : 'Public'),
        },
        {
          key: 'memberCount',
          header: 'Members',
          width: 2,
          sortable: true,
          render: (channel) => channel.memberCount.toLocaleString(this.host?.locale),
        },
        {
          key: 'readUntil',
          header: 'You',
          width: 2,
          sortable: true,
          render: (channel) => (joined(channel) ? 'Joined' : ''),
        },
      ],
      defaultSort: { key: 'name', direction: 'asc' },
      actions: [
        singleRowAction<Channel>('open', (channel) => this.#showChannel(channel), {
          label: 'Open',
          icon: icons.app,
          default: true,
        }),
        singleRowAction<Channel>('join', async (channel) => {
          if (await this.#join(channel)) {
            await this.#showChannel(channel);
          }
        }, {
          label: 'Join',
          icon: icons.add,
          visible: (channel) => !joined(channel),
        }),
        singleRowAction<Channel>('leave', (channel) => this.#leave(channel), {
          label: 'Leave',
          icon: icons.leave,
          visible: joined,
        }),
      ],
      empty: 'No channels yet',
    });
  }

  /**
   * A page of the tenant's members, for "People": a click on a name, or a double click on its row, writes them. The
   * user is one of them: their own space.
   */
  #tableOfPeople(): TableController<PersonRow> {
    return createDataTableController<PersonRow>({
      source: async (query) => {
        const { rows, total } = await (await this.#port()).findMembers({
          search: query.search,
          withMe: true,
          sort: query.sort?.key === 'online' ? 'active' : query.sort?.key === 'email' ? 'email' : 'name',
          descending: query.sort?.direction === 'desc',
          ...pagingOf(query),
        });

        return { rows: this.#known(rows), total };
      },
      rowKey: 'id',
      columns: [
        {
          key: 'name',
          header: 'Name',
          width: 3,
          sortable: true,
          render: (person) => {
            const line = document.createElement('span');

            line.style.cssText = 'display: inline-flex; align-items: center; gap: 0.625em';
            line.append(
              avatarNodeOf(person),
              linkOf(
                person.id === this.host?.user.id ? ownName(person.name) : person.name,
                () => void this.#write([person.id]),
              ),
            );

            return line;
          },
        },
        {
          key: 'email',
          header: 'Email',
          width: 4,
          sortable: true,
          hideable: true,
          render: (person) => person.email,
        },
        {
          key: 'online',
          header: 'Now',
          width: 2,
          sortable: true,
          render: (person) => (person.online ? 'Has Chat open' : ''),
        },
      ],
      defaultSort: { key: 'name', direction: 'asc' },
      actions: [
        singleRowAction<PersonRow>('write', (person) => this.#write([person.id]), {
          label: 'Write a message',
          icon: icons.write,
          default: true,
        }),
      ],
      empty: 'Nobody else is in this workspace yet',
    });
  }

  /** The list's entries: the user's channels and their direct messages. */
  #items(): ListDetailItem[] {
    // A favorite is in "Favorites" only, not in its own section too.
    const entryOf = (channel: Channel, section: string): ListDetailItem => {
      const unread = this.unread.get(channel.id) ?? 0;
      const group = channel.favorite ? 'Favorites' : section;

      return {
        id: channel.id,
        label: this.#nameOf(channel),
        icon: this.#iconOf(channel),
        group,
        // Its context menu and its ⋯: what the conversation's header offers.
        ...(channel.readUntil === null ? {} : { menu: this.#channelMenu(channel) }),
        // An unread message that mentions the user: an @ before the number.
        ...(unread > 0
          ? { marked: true, detail: this.mentioned.has(channel.id) ? `@ ${unread}` : String(unread) }
          : {}),
      };
    };

    const mine = this.#mine;
    const shown = this.#channel;

    const direct = mine.filter(({ kind }) => kind === 'direct');
    const own = direct.find((channel) => this.#isOwn(channel));

    return [
      // Before every section: the threads the user takes part in.
      { id: THREADS, label: 'Threads', icon: icons.threads },
      ...mine.filter(({ kind }) => kind !== 'direct').map((channel) => entryOf(channel, 'Channels')),
      // The user's own space first, also before it was opened for the first time: its channel is made then.
      own ? entryOf(own, 'Direct messages') : {
        id: OWN_SPACE,
        label: ownName(this.host?.user.name ?? ''),
        icon: icons.online,
        group: 'Direct messages',
      },
      ...direct.filter((channel) => channel !== own).map((channel) => entryOf(channel, 'Direct messages')),
      // A public channel opened from "Channels", to read before joining: in the list while it is shown.
      ...(shown && shown.readUntil === null ? [entryOf(shown, 'Not joined')] : []),
    ];
  }

  /** The channels the user is in, by their names. */
  get #mine(): Channel[] {
    return this.channels
      .filter(({ readUntil }) => readUntil !== null)
      .sort((one, other) => this.#nameOf(one).localeCompare(this.#nameOf(other)));
  }

  #conversation(channel: Channel) {
    const mine = channel.readUntil !== null;
    const direct = channel.kind === 'direct';
    const name = this.#nameOf(channel);

    return html`
      <div class="conversation">
        <div class="conversation-head">
        ${this.#avatarOf(channel)}
        <ui-page-header heading=${name} subheading=${this.#leadOf(channel)}>
          ${
      direct ? nothing : html`
            <ui-tooltip slot="actions" text="Members">
              <ui-button
                type="button"
                variant="subtle"
                aria-label=${`${channel.memberCount} members`}
                @click=${() => this.#showMembers(channel)}
              >
                <span class="icon" style=${`mask-image: ${icons.members}`}></span>
                ${channel.memberCount.toLocaleString(this.host?.locale)}
              </ui-button>
            </ui-tooltip>
          `
    }
          ${
      mine
        ? html`
            <ui-tooltip slot="actions" text=${channel.favorite ? 'Remove from favorites' : 'Add to favorites'}>
              <ui-button
                type="button"
                variant="subtle"
                aria-label="Favorite"
                aria-pressed=${channel.favorite ? 'true' : 'false'}
                @click=${() => this.#setFavorite(channel, !channel.favorite)}
              >
                <span class="icon" style=${`mask-image: ${
          channel.favorite ? icons.favorite : icons.noFavorite
        }`}></span>
              </ui-button>
            </ui-tooltip>
          `
        : nothing
    }
          ${
      mine && !direct
        ? html`
            <ui-menu-button
              slot="actions"
              variant="subtle"
              chevronless
              placement="bottom-end"
              aria-label="Channel"
              .items=${this.#channelMenu(channel)}
            >
              <span class="icon" style=${`mask-image: ${icons.more}`}></span>
            </ui-menu-button>
          `
        : nothing
    }
        </ui-page-header>
        </div>

        <div class="messages" @scroll=${this.#scrolled}>
          ${
      this.more
        ? html`
            <div class="earlier">
              <ui-button type="button" variant="link" @click=${this.#loadEarlier}>Show earlier messages</ui-button>
            </div>
          `
        : nothing
    }
          ${
      this.#shown.length === 0
        ? html`<p class="hint">No messages yet. ${mine ? 'Write the first one.' : ''}</p>`
        : this.#rows(mine)
    }
        </div>

        ${
      this.below
        ? html`
            <div class="below">
              <ui-button type="button" size="small" @click=${this.#toEnd}>
                <span class="icon" style=${`mask-image: ${icons.down}`}></span>
                New messages
              </ui-button>
            </div>
          `
        : nothing
    }

        ${
      mine
        ? html`
            <form class="composer" @submit=${this.#send} @focusout=${this.#closeMentions}>
              ${this.#mentions('channel')}
              <ui-textarea-field
                label="Message"
                placeholder=${
          this.#isOwn(channel) ? 'Note to yourself' : direct ? `Message to ${name}` : `Message in ${name}`
        }
                rows="1"
                max-rows="8"
                maxlength="4000"
                @keydown=${(event: KeyboardEvent) => this.#fieldKey('channel', event)}
                @input=${() => this.#lookForMention('channel')}
                @click=${() => this.#lookForMention('channel')}
              ></ui-textarea-field>
              <ui-tooltip text="Send">
                <ui-button variant="primary" aria-label="Send">
                  <span class="icon" style=${`mask-image: ${icons.send}`}></span>
                </ui-button>
              </ui-tooltip>
            </form>
          `
        : html`
            <div class="join">
              You read this channel without being in it.
              <ui-button type="button" variant="primary" @click=${() => this.#joinHere(channel)}>
                Join channel
              </ui-button>
            </div>
          `
    }
      </div>
    `;
  }

  /** The channel's messages that show: a deleted one only while it has replies. */
  get #shown(): readonly Message[] {
    return this.messages.filter(({ id, deleted_at }) => deleted_at === null || this.threads.has(id));
  }

  /** The first message of the open thread. */
  get #first(): Message | undefined {
    if (this.thread === '') {
      return undefined;
    }

    return this.#shown.find(({ id }) => id === this.thread)
      ?? (this.threadFirst?.id === this.thread ? this.threadFirst : undefined);
  }

  /** The messages, with a line before each new day and before the first unread one. */
  #rows(mine: boolean) {
    const me = this.host?.user.id;
    const messages = this.#shown;
    let unreadShown = false;

    const rows = messages.map((message, index) => {
      const before = messages[index - 1];
      const day = this.#dayOf(message.created_at);
      const newDay = before === undefined || this.#dayOf(before.created_at) !== day;

      const unread = !unreadShown
        && this.#unreadAfter !== null
        && message.author !== me
        && Date.parse(message.created_at) > Date.parse(this.#unreadAfter);

      unreadShown ||= unread;

      // A block: the messages of one author that follow each other closely, under one name.
      const first = newDay
        || unread
        || before?.author !== message.author
        || Date.parse(message.created_at) - Date.parse(before.created_at) > BLOCK_TIME;

      return { message, first, newDay, unread, day };
    });

    return repeat(
      rows,
      ({ message }) => message.id,
      ({ message, first, newDay, unread }) =>
        html`
          ${newDay ? html`<div class="divider"><span>${this.#dayLabel(message.created_at)}</span></div>` : nothing}
          ${unread ? html`<div class="divider" data-kind="unread"><span>New messages</span></div>` : nothing}
          ${this.#message(message, first, mine ? 'channel' : 'read')}
        `,
    );
  }

  /** The open thread: its first message, the replies, and what is written below them. */
  /** "Threads": the threads the user takes part in, each a way into it. */
  #threads() {
    return html`
      <div class="conversation">
        <ui-page-header
          heading="Threads"
          subheading="The threads you started or replied in, the one answered last first."
        ></ui-page-header>
        <div class="messages my-threads">
          ${
      this.myThreads.length === 0
        ? html`<p class="none">No threads yet. Reply to a message to start one.</p>`
        : repeat(this.myThreads, ({ id }) => id, (thread) => {
          const channel = this.channels.find(({ id }) => id === thread.channel);
          const author = thread.author === null ? undefined : this.people.get(thread.author);
          const kind = thread.channelKind === 'direct' ? 'online' : thread.channelKind;

          // Unread like the channel's messages: no reading state of the thread's own.
          const unread = (this.unread.get(thread.channel) ?? 0) > 0
            && channel?.readUntil != null
            && thread.last > channel.readUntil;

          return html`
            <button type="button" class="my-thread" @click=${() => void this.#openMyThread(thread)}>
              <span class="where">
                <span class="icon" style=${`mask-image: ${icons[kind]}`}></span>
                ${channel ? this.#nameOf(channel) : thread.channelName || 'Direct message'}
                ${unread ? html`<b>New</b>` : nothing}
              </span>
              <span class="what">
                ${
            thread.deleted_at !== null
              ? html`<i>This message was deleted.</i>`
              : html`<b>${author?.name ?? 'Somebody'}:</b> ${this.#written(thread.body)}`
          }
              </span>
              <span class="time">
                ${thread.replies === 1 ? '1 reply' : `${thread.replies} replies`}, last ${this.#whenOf(thread.last)}
              </span>
            </button>
          `;
        })
    }
          ${
      this.moreThreads
        ? html`
            <div class="earlier">
              <ui-button type="button" variant="link" @click=${() => void this.#loadMyThreads(true)}>
                Show more threads
              </ui-button>
            </div>
          `
        : nothing
    }
        </div>
      </div>
    `;
  }

  /** Shows "Threads" in the channel's place. */
  async #showThreads() {
    this.#keepDraft();
    this.selected = '';
    this.messages = [];
    this.threads = new Map();
    this.thread = '';
    this.threadFirst = null;
    this.replies = [];
    this.mention = null;
    this.threadsShown = true;

    await this.#loadMyThreads();
  }

  /** Loads the user's threads: the first page, or the next one after those there are. */
  async #loadMyThreads(further = false) {
    await this.#attempt(async () => {
      const skip = further ? this.myThreads.length : 0;
      const rows = await (await this.#port()).myThreads({ skip, take: THREADS_PAGE + 1 });

      const page = rows.slice(0, THREADS_PAGE).map(({ channel_kind, channel_name, replies, last_at, ...first }) => ({
        ...first,
        channelKind: channel_kind,
        channelName: channel_name,
        replies,
        last: last_at,
      }));

      await this.#needPeopleOf(page);

      // One answered meanwhile may come again on the next page.
      const known = new Set(further ? this.myThreads.map(({ id }) => id) : []);

      this.myThreads = [...(further ? this.myThreads : []), ...page.filter(({ id }) => !known.has(id))];
      this.moreThreads = rows.length > THREADS_PAGE;
    });
  }

  /** Opens one of the user's threads: its channel, with the thread beside it. */
  async #openMyThread({ channelKind: _kind, channelName: _name, replies: _replies, last: _last, ...first }: MyThread) {
    await this.#open(first.channel);

    if (this.selected !== first.channel) {
      return;
    }

    // An old one is not among the channel's latest messages.
    this.threadFirst = first;
    await this.#openThread(first.id);
  }

  #thread(channel: Channel) {
    const first = this.#first;

    if (!first) {
      return nothing;
    }

    const count = this.replies.length;

    return html`
      <div class="thread">
        <ui-page-header heading="Thread" subheading=${this.#nameOf(channel)}>
          <ui-tooltip slot="actions" text="Close thread">
            <ui-button type="button" variant="subtle" aria-label="Close thread" @click=${this.#closeThread}>
              <span class="icon" style=${`mask-image: ${icons.close}`}></span>
            </ui-button>
          </ui-tooltip>
        </ui-page-header>

        <div class="messages">
          ${this.#message(first, true, 'thread')}
          <div class="divider"><span>${
      count === 0 ? 'No replies yet' : count === 1 ? '1 reply' : `${count} replies`
    }</span></div>
          ${
      repeat(this.replies, ({ id }) => id, (reply, index) => {
        const before = this.replies[index - 1];

        const block = before?.author !== reply.author
          || Date.parse(reply.created_at) - Date.parse(before.created_at) > BLOCK_TIME;

        return this.#message(reply, block, 'thread');
      })
    }
        </div>

        ${
      channel.readUntil !== null
        ? html`
            <form class="composer" @submit=${this.#sendReply} @focusout=${this.#closeMentions}>
              ${this.#mentions('thread')}
              <ui-textarea-field
                label="Reply"
                placeholder="Reply in the thread"
                rows="1"
                max-rows="8"
                maxlength="4000"
                @keydown=${(event: KeyboardEvent) => this.#fieldKey('thread', event)}
                @input=${() => this.#lookForMention('thread')}
                @click=${() => this.#lookForMention('thread')}
              ></ui-textarea-field>
              <ui-tooltip text="Send reply">
                <ui-button aria-label="Send reply">
                  <span class="icon" style=${`mask-image: ${icons.reply}`}></span>
                </ui-button>
              </ui-tooltip>
            </form>
          `
        : nothing
    }
      </div>
    `;
  }

  /**
   * A message. `place`: among the channel's messages, with its replies' number and the way to reply (`channel`; `read`
   * without that way: the user is not in the channel), or in a thread.
   */
  #message(message: Message, first: boolean, place: 'channel' | 'read' | 'thread') {
    const author = message.author ? this.people.get(message.author) : undefined;
    const time = this.#timeOf(message.created_at);
    const deleted = message.deleted_at !== null;
    const summary = place === 'thread' ? undefined : this.threads.get(message.id);
    const own = !deleted && message.author === this.host?.user.id;

    // Replies the user has not read: written by somebody else since the channel was read last.
    const unread = summary !== undefined
      && this.#unreadAfter !== null
      && Date.parse(summary.last) > Date.parse(this.#unreadAfter);

    return html`
      <ui-context-menu .items=${deleted ? noEntries : this.#contextMenu(message, place)}>
      <div
        class="message"
        data-id=${message.id}
        ?data-first=${first}
        ?data-mentioned=${!deleted && this.#mentionsMe(message)}
        @click=${deleted ? nothing : this.#tapped}
      >
        ${first ? avatarOf(author) : html`<span class="time">${time}</span>`}
        <div>
          ${
      first
        ? html`<div class="by"><b>${author?.name || 'Somebody'}</b><span class="time">${time}</span></div>`
        : nothing
    }
          ${
      deleted
        ? html`<div class="body deleted">This message was deleted.</div>`
        : html`<div class="body">${this.#textOf(message.body)}${
          message.edited_at ? html` <span class="edited">(edited)</span>` : nothing
        }</div>`
    }
          ${
      summary
        ? html`
            <div class="replies">
              <ui-button type="button" variant="link" size="small" @click=${() => void this.#openThread(message.id)}>
                ${summary.replies === 1 ? '1 reply' : `${summary.replies} replies`}
              </ui-button>
              <span class="time">last ${this.#whenOf(summary.last)}</span>
              ${unread ? html`<b>New</b>` : nothing}
            </div>
          `
        : nothing
    }
        </div>
        <div class="actions">
          ${
      place === 'channel'
        ? html`
            <ui-tooltip text="Reply in thread">
              <ui-button
                type="button"
                variant="subtle"
                size="small"
                aria-label="Reply in thread"
                @click=${() => void this.#openThread(message.id)}
              >
                <span class="icon" style=${`mask-image: ${icons.reply}`}></span>
              </ui-button>
            </ui-tooltip>
          `
        : nothing
    }
          ${
      own
        ? html`
            <ui-menu-button
              variant="subtle"
              size="small"
              chevronless
              placement="bottom-end"
              aria-label="Message"
              .items=${this.#messageMenu(message)}
            >
              <span class="icon" style=${`mask-image: ${icons.more}`}></span>
            </ui-menu-button>
          `
        : nothing
    }
        </div>
      </div>
      </ui-context-menu>
    `;
  }

  /** A tap on a message, without a pointer that hovers: its menu, as the rows show no buttons then. */
  readonly #tapped = (event: MouseEvent) => {
    const onControl = event.composedPath().some((target) =>
      target instanceof Element && target.matches('a, button, ui-button, ui-menu-button, .replies')
    );

    if (onControl || !matchMedia('(hover: none)').matches || getSelection()?.isCollapsed === false) {
      return;
    }

    event.currentTarget?.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        composed: true,
        cancelable: true,
        button: 2,
        clientX: event.clientX,
        clientY: event.clientY,
      }),
    );
  };

  /** A message's context menu: what its buttons do, and its text to copy. The same list from render to render. */
  #contextMenu(message: Message, place: 'channel' | 'read' | 'thread'): MenuEntry[] {
    return this.#contextMenus.getOrInsertComputed(`${place}:${message.id}`, () => [
      ...(place === 'channel'
        ? [{ label: 'Reply in thread', icon: icons.reply, onSelect: () => void this.#openThread(message.id) }]
        : []),
      { label: 'Copy text', icon: icons.copy, onSelect: () => void this.#copy(message) },
      ...(message.author === this.host?.user.id
        ? [{
          items: [
            { label: 'Edit', icon: icons.write, onSelect: () => void this.#editMessage(message.id) },
            {
              label: 'Delete',
              icon: icons.trash,
              danger: true,
              onSelect: () => void this.#deleteMessage(message.id),
            },
          ],
        }]
        : []),
    ]);
  }

  /** A message's text into the clipboard, as it reads: the people it mentions by their names. */
  async #copy(message: Message) {
    try {
      await navigator.clipboard.writeText(this.#written(message.body));
      this.#toasts.success('Copied');
    } catch {
      this.#toasts.error('The text could not be copied.');
    }
  }

  /** A message's text as it shows: the people it mentions by their names, its web addresses as links. */
  #textOf(body: string) {
    const me = this.host?.user.id;

    // With the pattern's group: a text and a mentioned one's id in turn.
    return body.split(mentionPattern).map((part, index) =>
      index % 2 === 1
        ? html`<span class="mention" ?data-me=${part === me}>@${this.people.get(part)?.name || 'Somebody'}</span>`
        : linked(part)
    );
  }

  #mentionsMe(message: Message): boolean {
    return message.body.includes(`<@${this.host?.user.id}>`);
  }

  /** The people offered for the `@` typed in a field, over it. */
  #mentions(place: WritingPlace) {
    const mention = this.mention;

    if (mention?.place !== place) {
      return nothing;
    }

    return html`
      <ul class="mentions" role="listbox" aria-label="People to mention">
        ${
      mention.matches.map((person, index) =>
        html`
          <li
            role="option"
            aria-selected=${index === mention.index}
            ?data-active=${index === mention.index}
            @pointerdown=${(event: Event) => event.preventDefault()}
            @pointermove=${() => this.mention = { ...mention, index }}
            @click=${() => this.#mention(person)}
          >
            ${avatarOf(person, 'small')} ${person.name}
          </li>
        `
      )
    }
      </ul>
    `;
  }

  #messageMenu(message: Message): MenuEntry[] {
    return this.#menus.getOrInsertComputed(message.id, () => [
      { label: 'Edit', icon: icons.write, onSelect: () => void this.#editMessage(message.id) },
      { label: 'Delete', icon: icons.trash, danger: true, onSelect: () => void this.#deleteMessage(message.id) },
    ]);
  }

  /** Makes a channel a favorite of the user's, or no longer one: shown at once, put back when it fails. */
  async #setFavorite(channel: Channel, favorite: boolean) {
    const set = (value: boolean) => {
      this.channels = this.channels.map((one) => (one.id === channel.id ? { ...one, favorite: value } : one));
    };

    set(favorite);

    try {
      await (await this.#port()).setFavorite(channel.id, favorite);
    } catch (error) {
      set(!favorite);
      this.#toasts.error(messageOf(error));
    }
  }

  #channelMenu(channel: Channel): MenuEntry[] {
    const mayDelete = channel.created_by === this.host?.user.id || this.host?.tenant.role === 'admin';

    const favorite: MenuEntry = {
      label: channel.favorite ? 'Remove from favorites' : 'Add to favorites',
      icon: channel.favorite ? icons.favorite : icons.noFavorite,
      onSelect: () => void this.#setFavorite(channel, !channel.favorite),
    };

    // A direct channel is neither renamed nor left.
    if (channel.kind === 'direct') {
      return [favorite];
    }

    return [
      favorite,
      { label: 'Members', icon: icons.members, onSelect: () => void this.#showMembers(channel) },
      { label: 'Rename', icon: icons.write, onSelect: () => void this.#editChannel(channel) },
      { label: 'Leave', icon: icons.leave, onSelect: () => void this.#leave(channel) },
      ...(mayDelete
        ? [{ label: 'Delete', icon: icons.trash, danger: true, onSelect: () => void this.#deleteChannel(channel) }]
        : []),
    ];
  }

  /** A channel's name; a direct one's is the others in it, the user's own space has their name. */
  #nameOf(channel: Channel): string {
    if (this.#isOwn(channel)) {
      return ownName(this.host?.user.name ?? '');
    }

    return channel.kind === 'direct'
      ? channel.others.map((other) => this.people.get(other)?.name || 'Somebody').join(', ')
      : channel.name;
  }

  /** Whether a channel is the user's own space: the direct one with nobody else in it. */
  #isOwn(channel: Channel): boolean {
    return channel.kind === 'direct' && channel.others.length === 0;
  }

  /** Whether a channel is a direct one of several people: the user and more than one other. */
  #isGroup(channel: Channel): boolean {
    return channel.kind === 'direct' && channel.others.length > 1;
  }

  /** The other one of a direct channel of two. */
  #otherOf(channel: Channel): Person | undefined {
    return channel.others.length === 1 ? this.people.get(channel.others[0]!) : undefined;
  }

  /**
   * Who or what a channel is, before its name: a direct one's other member (the user in their own space), else a
   * circle with the icon of its kind (a direct one of several: people).
   */
  #avatarOf(channel: Channel) {
    const icon = this.#isGroup(channel) ? icons.members : channel.kind === 'direct' ? undefined : icons[channel.kind];

    if (icon !== undefined) {
      return html`
        <ui-avatar aria-hidden="true">
          <span class="icon" style=${`mask-image: ${icon}`}></span>
        </ui-avatar>
      `;
    }

    return avatarOf(this.#isOwn(channel) ? this.people.get(this.host?.user.id ?? '') : this.#otherOf(channel));
  }

  #iconOf(channel: Channel): string {
    if (channel.kind !== 'direct') {
      return icons[channel.kind];
    }

    if (this.#isGroup(channel)) {
      return icons.members;
    }

    return this.#isOwn(channel) || this.online.has(this.#otherOf(channel)?.id ?? '') ? icons.online : icons.offline;
  }

  /** The line below a channel's name: its topic, else what kind of channel it is. */
  #leadOf(channel: Channel): string {
    switch (channel.kind) {
      case 'direct':
        if (this.#isOwn(channel)) {
          return 'Your own space, for notes, drafts and links: nobody else reads it.';
        }

        if (this.#isGroup(channel)) {
          return `Direct message of ${channel.others.length + 1} people`;
        }

        return this.online.has(this.#otherOf(channel)?.id ?? '')
          ? 'Direct message · has Chat open'
          : 'Direct message';
      case 'private':
        return channel.topic || 'Private channel: only its members know of it.';
      case 'public':
        return channel.topic || 'Public channel: everybody in this workspace may join.';
    }
  }

  /** The day of a time in the user's time zone, as `2026-12-25`. */
  #dayOf(time: string | number): string {
    return new Date(time).toLocaleDateString('en-CA', this.#zone);
  }

  #dayLabel(time: string): string {
    const day = this.#dayOf(time);

    if (day === this.#dayOf(Date.now())) {
      return 'Today';
    }

    if (day === this.#dayOf(Date.now() - 86_400_000)) {
      return 'Yesterday';
    }

    return new Date(time).toLocaleDateString(this.host?.locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      ...this.#zone,
    });
  }

  /** When something was written, in a few words: today its time, else its day too. */
  #whenOf(time: string): string {
    if (this.#dayOf(time) === this.#dayOf(Date.now())) {
      return `at ${this.#timeOf(time)}`;
    }

    return `on ${
      new Date(time).toLocaleString(this.host?.locale, { dateStyle: 'medium', timeStyle: 'short', ...this.#zone })
    }`;
  }

  #timeOf(time: string): string {
    return new Date(time).toLocaleTimeString(this.host?.locale, { timeStyle: 'short', ...this.#zone });
  }

  get #zone(): { timeZone?: string } {
    return this.host?.timeZone ? { timeZone: this.host.timeZone } : {};
  }

  // Scrolling

  get #list(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>('.conversation .messages');
  }

  override updated(changed: Map<string, unknown>) {
    // What the search's field offers is in the top layer: no bar and no pane cuts it.
    const help = this.renderRoot.querySelector<HTMLElement>('.search-help');

    if (help && !help.matches(':popover-open')) {
      help.showPopover();
    }

    // A table shows what there is now whenever its view is shown again.
    if (changed.has('view') && this.view === 'channels') {
      this.#channelsTable.reload();
    }

    if (changed.has('view') && this.view === 'people') {
      this.#peopleTable.reload();
    }

    // Back in "Chats": the shown channel as the user left it, at its end, and read.
    if (changed.has('view') && this.view === 'chats') {
      this.#follow = true;

      if (this.#composer) {
        this.#composer.value = this.#drafts.get(this.selected) ?? '';
      }

      if (this.unread.has(this.selected)) {
        void this.#markRead(this.selected);
      }
    }

    // A thread shows its end: the reply written last.
    if (changed.has('replies') || changed.has('thread')) {
      const replies = this.renderRoot.querySelector<HTMLElement>('.thread .messages');

      if (replies) {
        replies.scrollTop = replies.scrollHeight;
      }
    }

    const list = this.#list;

    if (!list || !['messages', 'threads', 'selected', 'view'].some((key) => changed.has(key))) {
      return;
    }

    if (this.#keptFromEnd !== null) {
      // Earlier messages on top: what was in sight stays there.
      list.scrollTop = list.scrollHeight - this.#keptFromEnd;
      this.#keptFromEnd = null;
    } else if (this.#follow) {
      list.scrollTop = list.scrollHeight;
    }
  }

  readonly #scrolled = () => {
    const list = this.#list;

    if (list) {
      this.#follow = list.scrollHeight - list.scrollTop - list.clientHeight < END_DISTANCE;

      if (this.#follow) {
        this.below = false;
      }
    }
  };

  readonly #toEnd = () => {
    const list = this.#list;

    this.#follow = true;
    this.below = false;
    list?.scrollTo({ top: list.scrollHeight });
  };

  // Loading

  async #start() {
    try {
      const { id, name, email, picture } = this.#place.user;

      this.people = new Map([[id, { id, name: name || email, email, picture }]]);
      await this.#loadChannels();
    } catch (error) {
      this.error = messageOf(error);

      return;
    }

    this.#listenToMe();
    void this.#here();
    this.#beat = setInterval(() => void this.#here(), BEAT_TIME);

    this.#ready = true;

    // The place the app was opened at.
    if ((this.host?.route.path ?? '') !== '') {
      await this.#followRoute();

      return;
    }

    this.#routed = true;

    // Where the user was last, else what is unread, else their first channel.
    const mine = this.#mine;
    const last = mine.find(({ id }) => id === localStorage.getItem(this.#lastKey));
    const first = last ?? mine.find(({ id }) => this.unread.has(id)) ?? mine[0];

    // Not where the list and a conversation show one at a time (a phone): there the app starts with the list.
    if (first && !this.#narrow) {
      await this.#open(first.id);
    }
  }

  // The list's width, as the user left it on this device.
  #listWidth = localStorage.getItem(LIST_WIDTH_KEY) ?? '17em';

  readonly #listResized = (event: Event) => {
    const list = event.currentTarget as HTMLElement;

    if (event.target === list) {
      this.#listWidth = list.getAttribute('list-width') ?? this.#listWidth;
      localStorage.setItem(LIST_WIDTH_KEY, this.#listWidth);
    }
  };

  get #lastKey(): string {
    return `app-desk-chat:${this.host?.tenant.id}`;
  }

  /**
   * Takes the people the database gave into what the app knows of them, with who has Chat open; gives them as the
   * app's rows.
   */
  #known(records: readonly PersonRecord[]): PersonRow[] {
    const people = new Map(this.people);
    const online = new Set(this.online);
    let changed = false;

    const rows = records.map(({ user_id: id, name, picture, email, active }) => {
      const before = people.get(id);

      if (before?.name !== name || before.picture !== picture || online.has(id) !== active) {
        people.set(id, { id, name, email, picture });
        changed = true;

        if (active) {
          online.add(id);
        } else {
          online.delete(id);
        }
      }

      return { id, name, email, picture, online: active };
    });

    if (changed) {
      this.people = people;
      this.online = online;
    }

    return rows;
  }

  /** Asks for the people of the given ids that the app does not know yet: who wrote, who is mentioned. */
  async #needPeople(ids: Iterable<string | null>) {
    const missing = [...new Set(ids)].filter((id): id is string =>
      id !== null && !this.people.has(id) && !this.#asked.has(id)
    );

    if (missing.length === 0) {
      return;
    }

    for (const id of missing) {
      this.#asked.add(id);
    }

    try {
      this.#known(await (await this.#port()).people(missing));
    } catch (error) {
      console.error('The people could not be loaded.', error);

      for (const id of missing) {
        this.#asked.delete(id);
      }
    }
  }

  /** The people whose names messages show: their authors, and who they mention. */
  async #needPeopleOf(messages: readonly Message[]) {
    await this.#needPeople(
      messages.flatMap((
        { author, body },
      ) => [author, ...body.split(mentionPattern).filter((_, index) => index % 2 === 1)]),
    );
  }

  /** A page of the tenant's members with a text in their name or email address, who starts with it first. */
  async #findMembers(
    query: string,
    { channel, inChannel, take = MEMBERS_PAGE, skip = 0, sort = 'match' }: {
      channel?: string;
      inChannel?: boolean;
      take?: number;
      skip?: number;
      sort?: 'match' | 'name';
    } = {},
  ): Promise<{ people: PersonRow[]; total: number }> {
    const { rows, total } = await (await this.#port()).findMembers({
      search: query,
      ...(channel === undefined ? {} : { channel }),
      ...(inChannel === undefined ? {} : { inChannel }),
      sort,
      skip,
      take,
    });

    return { people: this.#known(rows), total };
  }

  /** A field to choose members by typing: its options come from the database, a few at a time. */
  #memberField(
    settings: { label: string; description?: string; multiple?: boolean; required?: boolean; channel?: string },
  ) {
    const { channel, ...props } = settings;

    return Object.assign(document.createElement('ui-autocomplete-field'), {
      ...props,
      placeholder: 'Type a name',
      minQueryLength: 0,
      load: async (query: string) => {
        const { people } = await this.#findMembers(query, {
          take: 20,
          ...(channel === undefined ? {} : { channel, inChannel: false }),
        });

        return people.map(({ id, name, email }) => ({ value: id, label: name, description: email }));
      },
    });
  }

  /** Says that the user has Chat open, and asks who of the people of their direct messages has. */
  async #here() {
    try {
      const chat = await this.#port();
      const others = this.channels.flatMap((channel) => channel.others);

      await chat.beat(true);

      if (others.length > 0) {
        this.#known(await chat.people(others));
      }
    } catch (error) {
      console.error('The heartbeat failed.', error);
    }
  }

  /** The user's channels (and the one shown without being in it), and what is unread in them. */
  async #loadChannels() {
    const chat = await this.#port();

    const [channels, unread, mentions] = await Promise.all([
      chat.myChannels(this.selected === '' ? null : this.selected),
      chat.unread(),
      chat.unreadMentions(),
    ]);

    this.channels = channels.map(channelOf);

    this.unread = new Map(
      unread
        // The shown channel is read while the user looks at it.
        .filter(({ channel }) => !this.#watches(channel))
        .map(({ channel, unread: count }) => [channel, count]),
    );

    this.mentioned = new Set(mentions.filter((id) => this.unread.has(id)));

    // The shown channel is gone: deleted, or a private one the user left.
    if (this.selected !== '' && !this.#channel) {
      this.selected = '';
      this.messages = [];
      this.threads = new Map();
      this.thread = '';
      this.replies = [];
    }

    void this.#listenToChannels();

    if (this.view === 'channels') {
      this.#channelsTable.reload();
    }

    // The names of the direct messages.
    await this.#needPeople(this.channels.flatMap((channel) => channel.others));
  }

  /** Whether the user looks at a channel now: "Chats" shows it, and the page is in sight. */
  #watches(channel: string): boolean {
    return (
      this.view === 'chats'
      && channel === this.selected
      && document.visibilityState === 'visible'
      // Not while the shell shows another app and keeps this one.
      && this.checkVisibility()
    );
  }

  /** What is typed and not sent, kept for its channel. */
  #keepDraft() {
    const draft = this.#composer?.value ?? '';

    if (this.selected !== '' && draft.trim() !== '') {
      this.#drafts.set(this.selected, draft);
    } else if (this.#composer) {
      this.#drafts.delete(this.selected);
    }
  }

  /**
   * A page of a channel's own messages (no replies), the oldest first, with their threads, and whether there are
   * earlier ones. With the deleted ones: one with replies still shows.
   */
  async #messagesOf(
    channel: string,
    before?: string,
  ): Promise<{ messages: Message[]; threads: Map<string, ThreadSummary>; more: boolean }> {
    const rows = await (await this.#port()).messages(channel, {
      ...(before === undefined ? {} : { before }),
      take: PAGE_SIZE + 1,
    });

    const messages = rows.slice(0, PAGE_SIZE).reverse();

    await this.#needPeopleOf(messages);

    return { messages, threads: await this.#threadsOf(messages.map(({ id }) => id)), more: rows.length > PAGE_SIZE };
  }

  /** Of the given messages those with replies, each with their number and the last one's time. */
  async #threadsOf(parents: readonly string[]): Promise<Map<string, ThreadSummary>> {
    const rows = await (await this.#port()).threadSummaries(parents);

    return new Map(rows.map(({ parent, replies, last_at }) => [parent, { replies, last: last_at }]));
  }

  /** The replies to a message changed: their number again. */
  async #countReplies(parent: string) {
    const channel = this.selected;

    try {
      const summary = (await this.#threadsOf([parent])).get(parent);

      if (this.selected !== channel) {
        return;
      }

      const threads = new Map(this.threads);

      if (summary) {
        threads.set(parent, summary);
      } else {
        threads.delete(parent);
      }

      this.threads = threads;
    } catch (error) {
      console.error('The replies could not be counted.', error);
    }
  }

  /** Shows a channel: its latest messages, read from now on. */
  async #open(id: string) {
    this.#keepDraft();

    // At once, before anything is loaded: the user may write right away.
    if (this.#composer) {
      this.#composer.value = this.#drafts.get(id) ?? '';
    }

    this.selected = id;
    this.threadsShown = false;
    this.messages = [];
    this.threads = new Map();
    this.thread = '';
    this.threadFirst = null;
    this.replies = [];
    this.mention = null;
    this.more = false;
    this.below = false;
    this.#follow = true;
    this.#menus.clear();
    this.#contextMenus.clear();

    // A public channel the user is not in: asked for by its id.
    if (!this.#channel && !(await this.#attempt(() => this.#loadChannels()))) {
      return;
    }

    const channel = this.#channel;

    if (!channel) {
      return;
    }

    this.#unreadAfter = (this.unread.get(id) ?? 0) > 0 ? channel.readUntil : null;
    localStorage.setItem(this.#lastKey, id);

    await this.updateComplete;

    // The field may be new only now; what the user typed meanwhile stays.
    if (this.#composer && this.#composer.value === '' && this.selected === id) {
      this.#composer.value = this.#drafts.get(id) ?? '';
    }

    await this.#attempt(async () => {
      const page = await this.#messagesOf(id);

      // The user went on meanwhile.
      if (this.selected === id) {
        // With what arrived while the page was on its way.
        this.messages = merged(page.messages, this.messages);
        this.threads = new Map([...page.threads, ...this.threads]);
        this.more = page.more;
        await this.#markRead(id);
      }
    });
  }

  readonly #loadEarlier = async () => {
    const id = this.selected;
    const first = this.messages[0];
    const list = this.#list;

    if (!first || !list) {
      return;
    }

    await this.#attempt(async () => {
      const page = await this.#messagesOf(id, first.created_at);

      if (this.selected === id) {
        this.#keptFromEnd = list.scrollHeight - list.scrollTop;
        this.messages = merged(page.messages, this.messages);
        this.threads = new Map([...page.threads, ...this.threads]);
        this.more = page.more;
      }
    });
  };

  // Threads

  /** Shows the thread of a message of the shown channel, beside it. */
  async #openThread(id: string) {
    if (this.thread === id) {
      this.#replyField?.focus();

      return;
    }

    this.thread = id;
    this.replies = [];

    await this.updateComplete;
    this.#replyField?.focus();

    await this.#attempt(async () => {
      const rows = await (await this.#port()).replies(id);

      await this.#needPeopleOf(rows);

      // The user went on meanwhile.
      if (this.thread === id) {
        // With what arrived while they were on their way.
        this.replies = merged(rows, this.replies);
      }
    });
  }

  readonly #closeThread = () => {
    this.thread = '';
    this.threadFirst = null;
    this.replies = [];
    this.#composer?.focus();
  };

  get #replyField() {
    return this.renderRoot.querySelector<TextareaFieldElement>('.thread ui-textarea-field');
  }

  readonly #sendReply = async (event?: Event) => {
    event?.preventDefault();

    const field = this.#replyField;
    const channel = this.#channel;
    const parent = this.thread;
    const body = this.#stored(field?.value.trim() ?? '');

    if (!field || !channel || parent === '' || body === '') {
      return;
    }

    field.value = '';
    field.focus();

    try {
      const sent = await (await this.#port()).send(channel.id, body, parent);

      this.#add(sent);
      void this.#notify(channel, sent);
      void this.#notifyMentioned(channel, sent);
    } catch (error) {
      // Back into the field, unless the user wrote on.
      if (field.value === '' && this.thread === parent) {
        field.value = body;
      }

      this.#toasts.error(messageOf(error));
    }
  };

  /** The user read a channel they are in up to now. */
  async #markRead(id: string) {
    const channel = this.channels.find((candidate) => candidate.id === id);

    if (!channel || channel.readUntil === null) {
      return;
    }

    const unread = new Map(this.unread);

    unread.delete(id);
    this.unread = unread;

    if (this.mentioned.has(id)) {
      this.mentioned = new Set([...this.mentioned].filter((channel) => channel !== id));
    }
    this.channels = this.channels.map((candidate) =>
      candidate.id === id ? { ...candidate, readUntil: new Date().toISOString() } : candidate
    );

    try {
      await (await this.#port()).markRead(id);
    } catch (error) {
      console.error('The channel could not be marked as read.', error);
    }
  }

  /** The app shows again after the shell showed another one: like coming back to the page. */
  readonly #sight = new IntersectionObserver((entries) => {
    if (entries.some(({ isIntersecting }) => isIntersecting)) {
      this.#visibilityChanged();
    }
  });

  readonly #visibilityChanged = () => {
    // Back at the page: what arrived meanwhile in the shown channel is read now.
    if (this.#watches(this.selected) && this.unread.has(this.selected)) {
      void this.#markRead(this.selected);
    }
  };

  // Live

  /**
   * A topic listens from now on (a new channel's, or again after the connection was lost): what was written before
   * it did is asked for, once for all topics of a moment. Not at the start, where everything was loaded just then.
   */
  #catchUp() {
    clearTimeout(this.#catchingUp);

    this.#catchingUp = setTimeout(async () => {
      if (!this.#started) {
        this.#started = true;

        return;
      }

      await this.#refresh();

      const id = this.selected;

      if (id === '' || !this.#channel) {
        return;
      }

      try {
        const page = await this.#messagesOf(id);

        if (this.selected === id) {
          this.messages = merged(this.messages, page.messages);
          this.threads = new Map([...this.threads, ...page.threads]);
        }
      } catch (error) {
        console.error('The messages could not be loaded.', error);
      }
    }, 300);
  }

  /** The user's own topic: put into a channel (somebody's first direct message) or out of one, also a deleted one. */
  #listenToMe() {
    void this.#port().then((chat) => {
      // Not when the app went meanwhile, or listens already.
      if (this.isConnected && !this.#ownTopic) {
        this.#ownTopic = chat.watchMemberships(() => void this.#refresh());
      }
    });
  }

  /**
   * A topic per channel the app has, the shown one first: its new and changed messages, and its new name. The
   * database sends them, to who reads the channel.
   */
  async #listenToChannels() {
    const chat = await this.#port();
    const shown = this.#channel;

    const wanted = new Set(
      [...(shown ? [shown] : []), ...this.channels].slice(0, MAX_TOPICS).map(({ id }) => id),
    );

    for (const [id, stop] of this.#topics) {
      if (!wanted.has(id)) {
        stop();
        this.#topics.delete(id);
      }
    }

    for (const id of wanted) {
      if (!this.#topics.has(id)) {
        this.#topics.set(
          id,
          chat.watchChannel(id, {
            onMessage: (message) => this.#arrived(message),
            onMessageChanged: (message) => this.#changed(message),
            onChannelChanged: () => void this.#refresh(),
            onListening: () => this.#catchUp(),
          }),
        );
      }
    }
  }

  async #refresh() {
    try {
      await this.#loadChannels();
    } catch (error) {
      console.error('The channels could not be loaded.', error);
    }
  }

  /** A new message, of anybody: in the shown channel it is added, in another one of the user's it is unread. */
  #arrived(message: Message) {
    const channel = this.channels.find(({ id }) => id === message.channel);
    const own = message.author === this.host?.user.id;

    if (!channel) {
      return;
    }

    void this.#needPeopleOf([message]);

    // A reply while "Threads" shows: its thread may be the user's.
    if (this.threadsShown && message.parent !== null) {
      void this.#loadMyThreads();
    }

    if (message.channel === this.selected) {
      this.#add(message);

      if (!own && !this.#follow && message.parent === null) {
        this.below = true;
      }
    }

    if (own || channel.readUntil === null) {
      return;
    }

    if (this.#watches(channel.id)) {
      void this.#markRead(channel.id);
    } else {
      this.unread = new Map(this.unread).set(channel.id, (this.unread.get(channel.id) ?? 0) + 1);

      if (this.#mentionsMe(message)) {
        this.mentioned = new Set(this.mentioned).add(channel.id);
      }
    }
  }

  /** A message was edited or deleted. */
  #changed(message: Message) {
    if (message.channel === this.selected) {
      this.#add(message);
    } else if (message.deleted_at !== null && this.unread.has(message.channel)) {
      // It may have been an unread one.
      void this.#refresh();
    }
  }

  /**
   * Puts a message of the shown channel among the others, in place of its form before: a reply into its thread,
   * where a deleted one goes; any other among the channel's, where a deleted one stays for its replies.
   */
  #add(message: Message) {
    if (message.channel !== this.selected) {
      return;
    }

    this.#menus.delete(message.id);

    if (this.threadFirst?.id === message.id) {
      this.threadFirst = message;
    }

    for (const place of ['channel', 'read', 'thread']) {
      this.#contextMenus.delete(`${place}:${message.id}`);
    }

    if (message.parent === null) {
      this.messages = merged(this.messages, [message]);

      return;
    }

    if (message.parent === this.thread) {
      this.replies = message.deleted_at === null
        ? merged(this.replies, [message])
        : this.replies.filter(({ id }) => id !== message.id);
    }

    void this.#countReplies(message.parent);
  }

  // Writing

  get #composer() {
    return this.renderRoot.querySelector<TextareaFieldElement>('.conversation ui-textarea-field');
  }

  #fieldOf(place: WritingPlace) {
    return place === 'thread' ? this.#replyField : this.#composer;
  }

  /** Enter sends, Shift+Enter starts a new line; while people are offered for an `@`, the keys choose among them. */
  #fieldKey(place: WritingPlace, event: KeyboardEvent) {
    const mention = this.mention?.place === place ? this.mention : null;

    if (mention && !event.isComposing) {
      const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;

      if (step !== 0) {
        const count = mention.matches.length;

        this.mention = { ...mention, index: (mention.index + step + count) % count };
      } else if (event.key === 'Enter' || event.key === 'Tab') {
        this.#mention(mention.matches[mention.index]!);
      } else if (event.key === 'Escape') {
        this.mention = null;
      } else {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      return;
    }

    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      void (place === 'thread' ? this.#sendReply() : this.#send());
    }
  }

  // Mentions

  /**
   * After a change of a field's text or caret: asks for the people for the `@` the caret is in, if any. Who reads
   * the channel, but the user: in a public one the tenant's members, its own first; in a private one its members;
   * in a direct one nobody.
   */
  #lookForMention(place: WritingPlace) {
    const field = this.#fieldOf(place);
    const channel = this.#channel;
    const caret = field?.selectionStart ?? null;
    const search = ++this.#mentionSearch;

    // An @ at the start of a word, and what follows it up to the caret: the start of a name.
    const typed = field && caret !== null ? /(?:^|\s)@([^@\s][^@\n]{0,30}|)$/.exec(field.value.slice(0, caret)) : null;

    if (!typed || !channel || caret === null || channel.kind === 'direct') {
      this.mention = null;

      return;
    }

    const query = typed[1]!;

    void this.#findMembers(query, {
      channel: channel.id,
      take: MENTION_CHOICES,
      ...(channel.kind === 'private' ? { inChannel: true } : {}),
    }).then(
      ({ people }) => {
        // The user typed on, or left the field, meanwhile.
        if (search === this.#mentionSearch) {
          this.mention = people.length > 0
            ? { place, start: caret - query.length - 1, matches: people, index: 0 }
            : null;
        }
      },
      (error: unknown) => console.error('The people could not be found.', error),
    );
  }

  /** Puts a person's name in place of the `@` being typed. */
  #mention(person: Person) {
    const mention = this.mention;
    const field = mention ? this.#fieldOf(mention.place) : null;

    if (!mention || !field) {
      return;
    }

    const name = `@${person.name} `;
    const caret = field.selectionStart ?? field.value.length;
    const end = mention.start + name.length;

    field.value = field.value.slice(0, mention.start) + name + field.value.slice(caret);
    field.setSelectionRange(end, end);
    field.focus();

    this.#picked.set(person.name, person.id);
    this.mention = null;
  }

  readonly #closeMentions = () => {
    this.#mentionSearch++;
    this.mention = null;
  };

  /** A written text as it is stored: the names of the chosen people as mentions, the longest name first. */
  #stored(text: string): string {
    return [...this.#picked]
      .sort(([a], [b]) => b.length - a.length)
      .reduce((body, [name, id]) => body.replaceAll(`@${name}`, `<@${id}>`), text);
  }

  /** A stored text as it is written: its mentions as names, which are sent as mentions again. */
  #written(body: string): string {
    return body.split(mentionPattern).map((part, index) => {
      const name = index % 2 === 1 ? this.people.get(part)?.name : undefined;

      if (name === undefined) {
        return index % 2 === 1 ? `<@${part}>` : part;
      }

      this.#picked.set(name, part);

      return `@${name}`;
    }).join('');
  }

  /** Rings the bell of the people a sent message mentions. */
  async #notifyMentioned(channel: Channel, sent: Message) {
    const mentioned = new Set(sent.body.split(mentionPattern).filter((_, index) => index % 2 === 1));
    const to = [...mentioned].filter((id) => id !== this.host?.user.id);

    if (to.length === 0 || channel.kind === 'direct') {
      return;
    }

    try {
      // Without their names, and a private channel's: the workspace's activity lists it for everybody.
      await this.host?.events.publish('mention', {
        text: `mentioned somebody in ${channel.kind === 'public' ? channel.name : 'a private channel'}`,
        data: { channel: channel.id, message: sent.id },
        to,
      });
    } catch (error) {
      console.error('The event could not be published.', error);
    }
  }

  readonly #send = async (event?: Event) => {
    event?.preventDefault();

    const field = this.#composer;
    const channel = this.#channel;
    const body = this.#stored(field?.value.trim() ?? '');

    if (!field || !channel || body === '') {
      return;
    }

    field.value = '';
    field.focus();

    try {
      const sent = await (await this.#port()).send(channel.id, body);

      // The user's own message is at the end, in sight, and nothing before it is new any more.
      this.#follow = true;
      this.#unreadAfter = null;
      this.#add(sent);
      void this.#notify(channel, sent);
      void this.#notifyMentioned(channel, sent);
    } catch (error) {
      // Back into the field, unless the user wrote on.
      if (field.value === '' && this.selected === channel.id) {
        field.value = body;
      }

      this.#toasts.error(messageOf(error));
    }
  };

  /**
   * A direct message rings the bell of each other one in it: once, until they read it, and not while they have Chat
   * open (there the list shows it).
   */
  async #notify(channel: Channel, sent: Message) {
    const away = channel.kind === 'direct' ? channel.others.filter((other) => !this.online.has(other)) : [];

    if (away.length === 0) {
      return;
    }

    try {
      const { me } = this.#place;
      const chat = await this.#port();
      const before = this.messages.findLast(({ id, author }) => id !== sent.id && author === me);

      // Not who has an earlier message of the user still unread: their bell rang already.
      const rung = async (other: string) => {
        const readUntil = await chat.readUntilOf(channel.id, other);

        return before !== undefined && readUntil !== null && Date.parse(readUntil) < Date.parse(before.created_at);
      };

      const to = (await Promise.all(away.map(async (other) => ((await rung(other)) ? [] : [other])))).flat();

      if (to.length === 0) {
        return;
      }

      // Without a name or a text: the workspace's activity lists it for everybody.
      await this.host?.events.publish('direct-message', {
        text: 'sent a direct message',
        data: { channel: channel.id },
        to,
      });
    } catch (error) {
      console.error('The event could not be published.', error);
    }
  }

  async #editMessage(id: string) {
    const message = [...this.messages, ...this.replies].find((candidate) => candidate.id === id);

    if (!message) {
      return;
    }

    const field = Object.assign(document.createElement('ui-textarea-field'), {
      label: 'Message',
      value: this.#written(message.body),
      required: true,
      rows: 3,
      maxRows: 12,
      maxLength: 4000,
    });

    const answer = await this.#dialogs.form({ title: 'Edit message', content: field, buttons: { confirm: 'Save' } });
    const body = this.#stored(field.value.trim());

    if (answer.canceled || body === '' || body === message.body) {
      return;
    }

    await this.#attempt(async () => {
      this.#add(await (await this.#port()).editMessage(id, body));
    });
  }

  async #deleteMessage(id: string) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: this.threads.has(id)
        ? 'Delete this message? Nobody will read it any more; its replies stay.'
        : 'Delete this message? Nobody will read it any more.',
      buttons: { confirm: 'Delete' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#attempt(async () => {
      this.#add(await (await this.#port()).deleteMessage(id));
    });
  }

  // The channels

  /**
   * Shows the list's filter, with the focus in it, or takes it away with what was typed: no filter that is not
   * seen narrows the list.
   */
  async #showFilter(shown: boolean, refocus = false) {
    this.filterShown = shown;
    this.filter = '';
    await this.updateComplete;

    if (shown) {
      this.renderRoot.querySelector<TextFieldElement>('.filter')?.focus();
    } else if (refocus) {
      this.renderRoot.querySelector<HTMLElement>('.filter-switch')?.focus();
    }
  }

  /**
   * The filter's keys: Enter opens the first conversation found, and the filter goes; Escape empties the filter,
   * and takes an empty one away.
   */
  #filterKey(event: KeyboardEvent, found: readonly ListDetailItem[]) {
    const first = found[0];

    if (event.key === 'Escape') {
      event.preventDefault();

      if (this.filter !== '') {
        this.filter = '';
      } else {
        void this.#showFilter(false, true);
      }
    } else if (event.key === 'Enter' && this.filter.trim() !== '' && first) {
      event.preventDefault();
      void this.#showFilter(false);
      void (first.id === THREADS
        ? this.#showThreads()
        : first.id === OWN_SPACE
        ? this.#write([])
        : this.#open(first.id));
    }
  }

  readonly #chosen = (event: CustomEvent<ListDetailSelectDetail>) => {
    // Only the list's own: the fields in the content tell of selected text by an event of this name.
    if (event.target !== event.currentTarget) {
      return;
    }

    if (event.detail.id === '') {
      // Back to the list, in a narrow place.
      this.selected = '';
      this.messages = [];
      this.threadsShown = false;
    } else if (event.detail.id === THREADS) {
      void this.#showThreads();
    } else if (event.detail.id === OWN_SPACE) {
      // Its entry before its channel: the direct channel with nobody else.
      event.preventDefault();
      void this.#write([]);
    } else if (event.detail.id !== this.selected) {
      void this.#open(event.detail.id);
    }
  };

  readonly #newChannel = async () => {
    const name = Object.assign(document.createElement('ui-text-field'), {
      label: 'Name',
      required: true,
      maxLength: 80,
    });

    const topic = Object.assign(document.createElement('ui-text-field'), {
      label: 'Topic',
      description: 'What it is about.',
      maxLength: 250,
    });

    const secret = Object.assign(document.createElement('ui-switch'), {
      label: 'Private',
      description: 'Only the members you add know of it. Else everybody in this workspace may read it and join.',
    });

    const members = this.#memberField({ label: 'Members', multiple: true });
    const form = document.createElement('ui-form-layout');

    form.append(name, topic, secret, members);

    const answer = await this.#dialogs.form({ title: 'New channel', content: form, buttons: { confirm: 'Create' } });

    if (answer.canceled) {
      return;
    }

    await this.#attempt(async () => {
      const id = await (await this.#port()).createChannel({
        name: name.value,
        topic: topic.value,
        private: secret.checked,
        members: members.values,
      });

      await this.#loadChannels();
      this.#show('chats');
      await this.#open(id);

      if (!secret.checked) {
        void this.host?.events
          .publish('channel-created', { text: `made the channel "${name.value.trim()}"`, data: { channel: id } })
          .catch((error: unknown) => console.error('The event could not be published.', error));
      }
    });
  };

  /** "Chats" with a channel, from another view. */
  async #showChannel(channel: Channel) {
    this.#show('chats');

    if (channel.id !== this.selected) {
      await this.#open(channel.id);
    }
  }

  /**
   * Asks for one or several members and opens the direct channel with them: also one the user has not written yet.
   * The same people again are the same channel.
   */
  async #newDirect() {
    const most = DIRECT_LIMIT - 1;

    const members = this.#memberField({
      label: 'To',
      description: 'One person, or several for a message among all of you.',
      multiple: true,
      required: true,
    });

    // More people are a channel: the dialog stays open until they are fewer.
    members.addEventListener('change', () => {
      members.error = members.values.length > most ? `At most ${most} people. For more, make a channel.` : '';
    });

    const answer = await this.#dialogs.form({
      title: 'New message',
      content: members,
      buttons: { confirm: 'Open' },
    });

    if (!answer.canceled && members.values.length > 0) {
      await this.#write(members.values);
    }
  }

  /** The direct channel with some people (none: the user's own space), made when there is none, ready to write. */
  async #write(people: readonly string[]) {
    await this.#attempt(async () => {
      const id = await (await this.#port()).openDirect(people);

      if (!this.channels.some((channel) => channel.id === id)) {
        await this.#loadChannels();
      }

      this.#show('chats');

      if (id !== this.selected) {
        await this.#open(id);
      }

      await this.updateComplete;
      this.#composer?.focus();
    });
  }

  /** Who is in a channel, a page at a time; one of them may add others. */
  async #showMembers(channel: Channel) {
    const list = document.createElement('div');
    const more = Object.assign(document.createElement('ui-button'), { type: 'button', variant: 'link' });
    let shown = 0;

    list.style.cssText = 'display: grid; gap: 0.5em; margin-block-end: 1em';
    more.style.justifySelf = 'start';

    const showMore = async () => {
      await this.#attempt(async () => {
        const { people, total } = await this.#findMembers('', {
          channel: channel.id,
          inChannel: true,
          sort: 'name',
          skip: shown,
        });

        more.remove();
        shown += people.length;

        for (const person of people) {
          const row = document.createElement('div');

          row.style.cssText = 'display: flex; align-items: center; gap: 0.625em';
          row.append(avatarNodeOf(person), `${person.name}${person.online ? ' · has Chat open' : ''}`);
          list.append(row);
        }

        if (shown < total && people.length > 0) {
          more.textContent = `Show more (${(total - shown).toLocaleString(this.host?.locale)})`;
          list.append(more);
        }
      });
    };

    more.addEventListener('click', () => void showMore());
    await showMore();

    const title = `Members of "${channel.name}"`;

    if (channel.readUntil === null) {
      await this.#dialogs.info({ title, content: list, icon: false });

      return;
    }

    const added = this.#memberField({ label: 'Add', multiple: true, channel: channel.id });
    const content = document.createElement('div');

    content.append(list, added);

    const answer = await this.#dialogs.form({ title, content, buttons: { confirm: 'Add', cancel: 'Close' } });

    if (answer.canceled || added.values.length === 0) {
      return;
    }

    await this.#attempt(async () => {
      await (await this.#port()).addMembers(channel.id, added.values);

      await this.#loadChannels();
    });
  }

  async #editChannel(channel: Channel) {
    const name = Object.assign(document.createElement('ui-text-field'), {
      label: 'Name',
      value: channel.name,
      required: true,
      maxLength: 80,
    });

    const topic = Object.assign(document.createElement('ui-text-field'), {
      label: 'Topic',
      value: channel.topic,
      maxLength: 250,
    });

    const form = document.createElement('ui-form-layout');

    form.append(name, topic);

    const answer = await this.#dialogs.form({
      title: `Rename "${channel.name}"`,
      content: form,
      buttons: { confirm: 'Save' },
    });

    if (answer.canceled || name.value.trim() === '') {
      return;
    }

    await this.#attempt(async () => {
      await (await this.#port()).renameChannel(channel.id, { name: name.value.trim(), topic: topic.value.trim() });

      await this.#loadChannels();
    });
  }

  /** The user joins a public channel; whether it worked. */
  async #join(channel: Channel): Promise<boolean> {
    return this.#attempt(async () => {
      await (await this.#port()).join(channel.id);

      await this.#loadChannels();
    });
  }

  /** Joins the shown channel, ready to write. */
  async #joinHere(channel: Channel) {
    if (await this.#join(channel)) {
      await this.updateComplete;
      this.#composer?.focus();
    }
  }

  async #leave(channel: Channel) {
    const last = channel.kind === 'private' && channel.memberCount === 1;

    const answer = await this.#dialogs.confirm({
      critical: last,
      content: last
        ? `Leave "${channel.name}"? You are its last member: the channel and its messages are deleted.`
        : channel.kind === 'private'
        ? `Leave "${channel.name}"? Only a member can add you again.`
        : `Leave "${channel.name}"? You can join again at any time.`,
      buttons: { confirm: 'Leave' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#attempt(async () => {
      await (await this.#port()).leave(channel.id);

      await this.#loadChannels();
    });
  }

  async #deleteChannel(channel: Channel) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Delete "${channel.name}" and all its messages, for everybody?`,
      buttons: { confirm: 'Delete' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#attempt(async () => {
      await (await this.#port()).deleteChannel(channel.id);

      await this.#loadChannels();
    });
  }

  /** Something the user asked for; whether it worked. A failure says so in a toast. */
  async #attempt(work: () => Promise<void>): Promise<boolean> {
    try {
      await work();

      return true;
    } catch (error) {
      this.#toasts.error(messageOf(error));

      return false;
    }
  }
}

/** The database's names for the sorts of the table of channels, by its columns' keys. */
const channelSorts: Readonly<Record<string, ChannelQuery['sort']>> = {
  name: 'name',
  kind: 'kind',
  memberCount: 'members',
  readUntil: 'joined',
};

/** A channel as the app has it, from the database's. */
function channelOf(
  { members, read_until, others, favorite = false, ...channel }: ChannelRecord,
): Channel {
  return { ...channel, memberCount: members, others: others ?? [], readUntil: read_until, favorite };
}

/** What a table's query asks of a page, for the database's functions. */
function pagingOf({ page, pageSize }: RowQuery): { skip: number; take: number } {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

/** No entries of a menu: a deleted message's, which keeps the browser's own context menu. */
const noEntries: readonly MenuEntry[] = [];

/** Messages put together, each once (the later form of one wins), the oldest first. */
function merged(one: readonly Message[], other: readonly Message[]): Message[] {
  const byId = new Map([...one, ...other].map((message) => [message.id, message]));

  return [...byId.values()].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
}

/** A text with its web addresses as links. */
function linked(text: string) {
  // An address ends before the punctuation of the sentence around it.
  return text.split(/(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]])/).map((part, index) =>
    index % 2 === 1
      ? html`<ui-link><a
          href=${part}
          target="_blank"
          rel="noopener noreferrer"
          @contextmenu=${(event: Event) => event.stopPropagation()}
        >${part}</a></ui-link>`
      : part
  );
}

/** A text as a link that runs something, for a table's cell. */
function linkOf(text: string, run: () => void): HTMLElement {
  const link = Object.assign(document.createElement('ui-button'), {
    variant: 'link',
    type: 'button',
    textContent: text,
  });

  link.addEventListener('click', run);

  return link;
}

/** A person's avatar, beside their name: so not read by assistive tech. */
function avatarOf(person: Person | undefined, size: AvatarSize = 'medium') {
  return html`
    <ui-avatar name=${person?.name ?? ''} src=${person?.picture ?? ''} size=${size} aria-hidden="true"></ui-avatar>
  `;
}

/** The same as a node, for a table's cell and a dialog's content. */
function avatarNodeOf(person: Person): HTMLElement {
  const avatar = Object.assign(document.createElement('ui-avatar'), {
    name: person.name,
    src: person.picture ?? '',
    size: 'small',
  });

  avatar.ariaHidden = 'true';

  return avatar;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const noSections: readonly ListDetailGroup[] = [];

/** Whether a name has every word of a typed text, in any case. */
function matches(name: string, typed: string): boolean {
  const lower = name.toLowerCase();

  return typed.toLowerCase().split(/\s+/).every((word) => lower.includes(word));
}

/** The user's name where it stands for their own space. */
function ownName(name: string): string {
  return `${name} (you)`;
}
