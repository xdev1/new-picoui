import type { AppHost } from '../../src/main/apps.js';

export type {
  ChannelKind,
  ChannelQuery,
  ChannelRecord,
  ChannelWatcher,
  ChatPort,
  FoundMessage,
  MemberQuery,
  Message,
  MessageSearch,
  PersonRecord,
  ThreadRecord,
};
export { chatOf, DIRECT_LIMIT };

/** How many people a direct channel has at most, the user among them: more are a channel. */
const DIRECT_LIMIT = 8;

type ChannelKind = 'public' | 'private' | 'direct';

/** A member of the tenant, or a former one, with whether they have Chat open now. */
type PersonRecord = { user_id: string; name: string; picture: string; email: string; active: boolean };

/** A channel as the backend gives it. */
type ChannelRecord = {
  id: string;
  kind: ChannelKind;
  /** `''` for a direct one. */
  name: string;
  topic: string;
  created_by: string | null;
  /** How many members it has. */
  members: number;
  /** Up to when the user read it; `null`: the user is not in it. */
  read_until: string | null;
  /** A direct one's other members; none or left out: nobody, as in the user's own space. */
  others?: readonly string[] | null;
  /** Whether it is one of the user's favorites. */
  favorite?: boolean;
};

/** A message of a channel. */
type Message = {
  id: string;
  channel: string;
  /** The first message of the thread it is a reply in; `null`: a message of the channel itself. */
  parent: string | null;
  /** Its author's id; `null`: the account is gone. */
  author: string | null;
  /** Its text; `''` once it is deleted. */
  body: string;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
};

/** A thread the user takes part in: its first message, with its channel and its replies. */
type ThreadRecord = Message & { channel_kind: ChannelKind; channel_name: string; replies: number; last_at: string };

/** A message a search found, with its channel. */
type FoundMessage = Message & { channel_kind: ChannelKind; channel_name: string };

/** What a search of the messages asks for; every part narrows it. */
type MessageSearch = {
  /** Texts the message has, all of them, whatever their case. */
  terms: readonly string[];
  /** Texts of which its author's name has one; none: anybody's. */
  authors: readonly string[];
  /** The ids of the channels it may be in; `null`: any the user may read. */
  channels: readonly string[] | null;
  /** Written at this moment or later. */
  after?: string;
  /** Written before this moment. */
  before?: string;
};

/** A page of the channels with a name that the user may read. */
type ChannelQuery = {
  /** A text the name has; `''`: any. */
  search: string;
  /** `joined`: the user's own first. */
  sort: 'name' | 'kind' | 'members' | 'joined';
  descending: boolean;
  skip: number;
  take: number;
};

/** A page of the tenant's members. */
type MemberQuery = {
  /** A text the name or the email address has; `''`: any. */
  search: string;
  /** With `inChannel`: only the members of this channel (`true`), or only who is not in it (`false`). */
  channel?: string;
  inChannel?: boolean;
  /** With the user themselves; else only the others. */
  withMe?: boolean;
  /** `match`: who starts with the text first; `active`: who has Chat open first. */
  sort: 'match' | 'name' | 'email' | 'active';
  descending?: boolean;
  skip: number;
  take: number;
};

/** What a channel tells its readers while they listen. */
type ChannelWatcher = {
  /** A new message, of anybody, also the user's own. */
  onMessage(message: Message): void;
  /** A message was edited or deleted. */
  onMessageChanged(message: Message): void;
  /** The channel's name or topic changed. */
  onChannelChanged(): void;
  /** Listening started, or started again after it was lost: what came meanwhile is to be loaded. */
  onListening(): void;
};

/** A tenant's chat for the signed-in user: its channels, their messages and threads, and the people. */
type ChatPort = {
  // The channels

  /** The user's channels, and `also` (a public channel shown without being in it). */
  myChannels(also: string | null): Promise<ChannelRecord[]>;
  /** The numbers of unread messages of the user's channels that have any. */
  unread(): Promise<{ channel: string; unread: number }[]>;
  /** The ids of the user's channels with an unread message that mentions them. */
  unreadMentions(): Promise<string[]>;
  findChannels(query: ChannelQuery): Promise<{ rows: ChannelRecord[]; total: number }>;
  /** Makes a channel with the user and the given members in it; its id. A name that is taken is refused. */
  createChannel(
    channel: { name: string; topic: string; private: boolean; members: readonly string[] },
  ): Promise<string>;
  /**
   * The id of the direct channel of the user and the given members (none: the user's own space), made when there is
   * none: one per set of people, at most `DIRECT_LIMIT` of them.
   */
  openDirect(others: readonly string[]): Promise<string>;
  renameChannel(id: string, names: { name: string; topic: string }): Promise<void>;
  /** Deletes the channel and its messages, for everybody. */
  deleteChannel(id: string): Promise<void>;
  /** The user joins a public channel. */
  join(id: string): Promise<void>;
  /** The user leaves a channel; a private one that its last member leaves is deleted. */
  leave(id: string): Promise<void>;
  addMembers(id: string, users: readonly string[]): Promise<void>;
  setFavorite(id: string, favorite: boolean): Promise<void>;
  /** The user read the channel up to now. */
  markRead(id: string): Promise<void>;
  /** Up to when a member read a channel; `null`: not known. */
  readUntilOf(channel: string, user: string): Promise<string | null>;

  // The people

  /** The people of the ids, as far as they are or were members of the tenant. */
  people(ids: readonly string[]): Promise<PersonRecord[]>;
  findMembers(query: MemberQuery): Promise<{ rows: PersonRecord[]; total: number }>;
  /** Says that the user has Chat open (`here`), or no longer. */
  beat(here: boolean): Promise<void>;

  // The messages

  /**
   * A channel's own messages (no replies, with the deleted ones), the newest first: those before a time, at most
   * `take`.
   */
  messages(channel: string, page: { before?: string; take: number }): Promise<Message[]>;
  /** The replies to a message that are not deleted, the oldest first. */
  replies(parent: string): Promise<Message[]>;
  /** Of the given messages those with replies, each with their number and the last one's time. */
  threadSummaries(parents: readonly string[]): Promise<{ parent: string; replies: number; last_at: string }[]>;
  /** The threads the user takes part in, the one answered last first. */
  myThreads(page: { skip: number; take: number }): Promise<ThreadRecord[]>;
  /**
   * The messages and replies the user may read that fit a search, the newest first; not the deleted ones. A
   * search that asks for nothing finds nothing.
   */
  search(search: MessageSearch, page: { skip: number; take: number }): Promise<FoundMessage[]>;
  /** One message the user may read; `null`: there is none of the id. */
  message(id: string): Promise<Message | null>;
  /** Writes a message into a channel, or with `parent` a reply into that message's thread. */
  send(channel: string, body: string, parent?: string): Promise<Message>;
  editMessage(id: string, body: string): Promise<Message>;
  /** Deletes a message: it stays, without its text. */
  deleteMessage(id: string): Promise<Message>;

  // Live

  /** Listens to a channel the user may read; the function it gives ends it. */
  watchChannel(id: string, watcher: ChannelWatcher): () => void;
  /** Tells when the user was put into a channel or is out of one; the function it gives ends it. */
  watchMemberships(listener: () => void): () => void;
};

/** The tenant's chat on the backend the app runs on: only its adapter is loaded. */
async function chatOf({ backend, tenant, user }: Pick<AppHost, 'backend' | 'tenant' | 'user'>): Promise<ChatPort> {
  return backend.kind === 'supabase'
    ? (await import('./infra/supabase.js')).chatOf(backend.client, tenant.id, user.id)
    : (await import('./infra/in-memory.js')).chatOf(tenant.id, user);
}
