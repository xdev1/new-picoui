import type {
  ChannelRecord,
  ChannelWatcher,
  ChatPort,
  FoundMessage,
  Message,
  PersonRecord,
  ThreadRecord,
} from '../ports.js';
import { DIRECT_LIMIT } from '../ports.js';

export { chatOf };

type StoredChannel = {
  id: string;
  kind: ChannelRecord['kind'];
  name: string;
  topic: string;
  created_by: string | null;
  /** A direct one's members' ids, sorted and joined (one id: somebody's own space); else `''`. */
  direct: string;
};

type Membership = { channel: string; user: string; read_until: string; favorite: boolean };

/** A tenant's chat in the page's memory. */
type TenantChat = {
  people: Map<string, PersonRecord>;
  channels: StoredChannel[];
  members: Membership[];
  messages: Message[];
  watchers: Map<string, Set<ChannelWatcher>>;
  /** Who listens for their memberships, by the user's id. */
  membershipListeners: Map<string, Set<() => void>>;
};

const MINUTE = 60 * 1000;

/** How long a made-up colleague takes to answer a direct message. */
const ANSWER_DELAY = 1500;

/** The made-up colleagues of every tenant: the demo's shell tells an app nothing of its members. */
const colleagues: readonly PersonRecord[] = [
  { user_id: 'chat-demo-priya', name: 'Priya Nair', email: 'priya.nair@example.test', picture: '', active: true },
  { user_id: 'chat-demo-jonas', name: 'Jonas Weber', email: 'jonas.weber@example.test', picture: '', active: true },
  { user_id: 'chat-demo-mei', name: 'Mei Tanaka', email: 'mei.tanaka@example.test', picture: '', active: false },
  { user_id: 'chat-demo-sam', name: 'Sam Okafor', email: 'sam.okafor@example.test', picture: '', active: false },
  { user_id: 'chat-demo-lena', name: 'Lena Fischer', email: 'lena.fischer@example.test', picture: '', active: false },
];

const answers = [
  'Good point, I will have a look.',
  'Thanks! Let us talk about it in the weekly.',
  'Sounds good to me.',
  'I am in a meeting, more later.',
] as const;

/** Every tenant's chat in the page's memory, by the tenant's id: gone with the page. */
const tenants = new Map<string, TenantChat>();

const directOf = (users: readonly string[]) => [...new Set(users)].sort().join('+');

/** What a tenant starts with: the colleagues, two channels they wrote in, and a direct message to the first user. */
function firstChat(me: string): TenantChat {
  const [priya, jonas, mei, sam, lena] = colleagues.map(({ user_id }) => user_id) as [
    string,
    string,
    string,
    string,
    string,
  ];
  const ago = (minutes: number) => new Date(Date.now() - minutes * MINUTE).toISOString();

  const message = (
    id: string,
    channel: string,
    author: string,
    body: string,
    minutes: number,
    parent: string | null = null,
  ) =>
    ({
      id,
      channel,
      parent,
      author,
      body,
      created_at: ago(minutes),
      edited_at: null,
      deleted_at: null,
    }) satisfies Message;

  const direct = directOf([me, priya]);

  return {
    people: new Map(colleagues.map((person) => [person.user_id, person])),
    channels: [
      {
        id: 'general',
        kind: 'public',
        name: 'general',
        topic: 'What everybody should know',
        created_by: priya,
        direct: '',
      },
      { id: 'launch', kind: 'public', name: 'launch', topic: 'The release in January', created_by: jonas, direct: '' },
      { id: 'random', kind: 'public', name: 'random', topic: 'Everything else', created_by: mei, direct: '' },
      { id: 'direct-priya', kind: 'direct', name: '', topic: '', created_by: priya, direct },
    ],
    members: [
      ...[priya, jonas, mei, sam, lena].map((user) => ({
        channel: 'general',
        user,
        read_until: ago(0),
        favorite: false,
      })),
      ...[priya, jonas, sam].map((user) => ({ channel: 'launch', user, read_until: ago(0), favorite: false })),
      ...[mei, lena].map((user) => ({ channel: 'random', user, read_until: ago(0), favorite: false })),
      { channel: 'direct-priya', user: priya, read_until: ago(0), favorite: false },
      // The first user: in two of the channels, with something unread.
      { channel: 'general', user: me, read_until: ago(60), favorite: true },
      { channel: 'launch', user: me, read_until: ago(300), favorite: false },
      { channel: 'direct-priya', user: me, read_until: ago(45), favorite: false },
    ],
    messages: [
      message(
        'm1',
        'general',
        priya,
        'Welcome to the workspace! This channel is for what everybody should know.',
        3 * 24 * 60,
      ),
      message(
        'm2',
        'general',
        jonas,
        'The office is closed between the years. See https://example.test/holidays',
        26 * 60,
      ),
      message('m3', 'general', mei, 'Who is in on Monday?', 120),
      message('m4', 'general', sam, 'I am.', 110, 'm3'),
      message('m5', 'general', lena, 'Me too, from ten.', 30, 'm3'),
      message('m6', 'launch', jonas, 'The features are frozen. Two weeks of testing from now.', 26 * 60),
      message('m7', 'launch', priya, `<@${me}> can you write the release notes?`, 90),
      message('m8', 'launch', sam, 'The test plan is in Files, in "Reports".', 20),
      message('m9', 'random', mei, 'Anybody for lunch at twelve?', 200),
      message('m10', 'direct-priya', priya, 'Hi! Do you have a minute for the launch plan today?', 40),
    ],
    watchers: new Map(),
    membershipListeners: new Map(),
  };
}

function chatOf(tenantId: string, user: { id: string; name: string; email: string; picture: string }): ChatPort {
  const me = user.id;
  const own = tenants.getOrInsertComputed(tenantId, () => firstChat(me));

  own.people.set(me, { user_id: me, name: user.name, email: user.email, picture: user.picture, active: true });

  // Another user of the demo starts in the channel for everybody.
  if (!own.members.some((member) => member.user === me)) {
    own.members.push({ channel: 'general', user: me, read_until: new Date().toISOString(), favorite: false });
  }

  const now = () => new Date().toISOString();
  const mine = (channel: string) => own.members.find((member) => member.channel === channel && member.user === me);
  const membersOf = (channel: string) => own.members.filter((member) => member.channel === channel);
  const mentionOf = (id: string) => `<@${id}>`;

  const channelOf = (id: string): StoredChannel => {
    const channel = own.channels.find((candidate) => candidate.id === id);

    if (!channel) {
      throw new Error('This channel is gone.');
    }

    return channel;
  };

  const messageOf = (id: string): Message => {
    const message = own.messages.find((candidate) => candidate.id === id);

    if (!message) {
      throw new Error('This message is gone.');
    }

    return message;
  };

  const recordOf = (channel: StoredChannel): ChannelRecord => {
    const members = membersOf(channel.id);
    const membership = mine(channel.id);

    return {
      id: channel.id,
      kind: channel.kind,
      name: channel.name,
      topic: channel.topic,
      created_by: channel.created_by,
      members: members.length,
      read_until: membership?.read_until ?? null,
      others: channel.kind === 'direct' ? members.map(({ user }) => user).filter((user) => user !== me) : null,
      favorite: membership?.favorite ?? false,
    };
  };

  /** The unread messages of a channel the user is in: of others, after what the user read. */
  const unreadOf = (membership: Membership) =>
    own.messages.filter(
      (message) =>
        message.channel === membership.channel
        && message.author !== me
        && message.deleted_at === null
        && message.created_at > membership.read_until,
    );

  /** Tells a channel's listeners, a moment later, as a server would. */
  const tell = (channel: string, work: (watcher: ChannelWatcher) => void) => {
    setTimeout(() => {
      for (const watcher of own.watchers.get(channel) ?? []) {
        work(watcher);
      }
    });
  };

  const tellMembers = (users: readonly string[]) => {
    setTimeout(() => {
      for (const id of users) {
        for (const listener of own.membershipListeners.get(id) ?? []) {
          listener();
        }
      }
    });
  };

  const write = (channel: string, author: string, body: string, parent?: string): Message => {
    const first = parent === undefined ? null : messageOf(parent);

    const message: Message = {
      id: crypto.randomUUID(),
      channel,
      // One level: a reply to a reply belongs to the same first message.
      parent: first ? (first.parent ?? first.id) : null,
      author,
      body,
      created_at: now(),
      edited_at: null,
      deleted_at: null,
    };

    own.messages.push(message);
    tell(channel, (watcher) => watcher.onMessage({ ...message }));

    return { ...message };
  };

  const removeChannel = (id: string) => {
    const users = membersOf(id).map((member) => member.user);

    own.channels = own.channels.filter((channel) => channel.id !== id);
    own.members = own.members.filter((member) => member.channel !== id);
    own.messages = own.messages.filter((message) => message.channel !== id);
    tellMembers(users);
  };

  const nameTaken = (name: string, but = '') =>
    own.channels.some((channel) => channel.id !== but && channel.kind !== 'direct' && channel.name === name);

  const pageOf = <Row>(rows: readonly Row[], { skip, take }: { skip: number; take: number }) => ({
    rows: rows.slice(skip, skip + take),
    total: rows.length,
  });

  return {
    async myChannels(also) {
      return own.channels
        .filter((channel) => mine(channel.id) !== undefined || (channel.id === also && channel.kind === 'public'))
        .map(recordOf);
    },

    async unread() {
      return own.members
        .filter((member) => member.user === me)
        .map((member) => ({ channel: member.channel, unread: unreadOf(member).length }))
        .filter(({ unread }) => unread > 0);
    },

    async unreadMentions() {
      return own.members
        .filter((member) => member.user === me && unreadOf(member).some(({ body }) => body.includes(mentionOf(me))))
        .map((member) => member.channel);
    },

    async findChannels({ search, sort, descending, skip, take }) {
      const text = search.trim().toLowerCase();

      const rows = own.channels
        .filter((channel) =>
          channel.kind === 'public' || (channel.kind === 'private' && mine(channel.id) !== undefined)
        )
        .filter((channel) => channel.name.toLowerCase().includes(text))
        .map(recordOf)
        .sort((one, other) =>
          sort === 'members'
            ? one.members - other.members
            : sort === 'joined'
            ? Number(other.read_until !== null) - Number(one.read_until !== null)
            : sort === 'kind'
            ? one.kind.localeCompare(other.kind)
            : one.name.localeCompare(other.name)
        );

      return pageOf(descending ? rows.reverse() : rows, { skip, take });
    },

    async createChannel({ name, topic, private: secret, members }) {
      const trimmed = name.trim();

      if (trimmed === '') {
        throw new Error('A channel needs a name.');
      }

      if (nameTaken(trimmed)) {
        throw new Error('A channel of this name exists already.');
      }

      const id = crypto.randomUUID();
      const users = [...new Set([me, ...members])];

      own.channels.push({
        id,
        kind: secret ? 'private' : 'public',
        name: trimmed,
        topic: topic.trim(),
        created_by: me,
        direct: '',
      });
      own.members.push(...users.map((member) => ({ channel: id, user: member, read_until: now(), favorite: false })));
      tellMembers(users);

      return id;
    },

    async openDirect(others) {
      const users = [...new Set([me, ...others])];

      if (users.some((user) => !own.people.has(user))) {
        throw new Error('This member is gone.');
      }

      if (users.length > DIRECT_LIMIT) {
        throw new Error(`A direct message has at most ${DIRECT_LIMIT} people.`);
      }

      const direct = directOf(users);
      const existing = own.channels.find((channel) => channel.direct === direct);

      if (existing) {
        return existing.id;
      }

      const id = crypto.randomUUID();

      own.channels.push({ id, kind: 'direct', name: '', topic: '', created_by: me, direct });
      own.members.push(...users.map((member) => ({ channel: id, user: member, read_until: now(), favorite: false })));
      tellMembers(users);

      return id;
    },

    async renameChannel(id, { name, topic }) {
      const channel = channelOf(id);

      if (nameTaken(name, id)) {
        throw new Error('A channel of this name exists already.');
      }

      channel.name = name;
      channel.topic = topic;
      tell(id, (watcher) => watcher.onChannelChanged());
    },

    async deleteChannel(id) {
      const channel = channelOf(id);

      if (channel.kind === 'direct' || channel.created_by !== me) {
        throw new Error('Only who made a channel deletes it.');
      }

      removeChannel(id);
    },

    async join(id) {
      if (channelOf(id).kind !== 'public') {
        throw new Error('Only a public channel is joined.');
      }

      if (!mine(id)) {
        own.members.push({ channel: id, user: me, read_until: now(), favorite: false });
      }
    },

    async leave(id) {
      const channel = channelOf(id);

      if (channel.kind === 'direct') {
        throw new Error('Nobody leaves a direct channel.');
      }

      own.members = own.members.filter((member) => !(member.channel === id && member.user === me));

      // A private channel without members is of no use to anybody.
      if (channel.kind === 'private' && membersOf(id).length === 0) {
        removeChannel(id);
      }
    },

    async addMembers(id, users) {
      channelOf(id);

      const added = users.filter((member) => !membersOf(id).some((existing) => existing.user === member));

      own.members.push(...added.map((member) => ({ channel: id, user: member, read_until: now(), favorite: false })));
      tellMembers(added);
    },

    async setFavorite(id, favorite) {
      const membership = mine(id);

      if (!membership) {
        throw new Error('Only a channel you are in is a favorite.');
      }

      membership.favorite = favorite;
    },

    async markRead(id) {
      const membership = mine(id);

      if (membership) {
        membership.read_until = now();
      }
    },

    async readUntilOf(channel, member) {
      return own.members.find((one) => one.channel === channel && one.user === member)?.read_until ?? null;
    },

    async people(ids) {
      return ids.flatMap((id) => own.people.get(id) ?? []);
    },

    async findMembers({ search, channel, inChannel, withMe = false, sort, descending = false, skip, take }) {
      const text = search.trim().toLowerCase();
      const inside = new Set(channel === undefined ? [] : membersOf(channel).map((member) => member.user));
      const starts = (person: PersonRecord) => Number(!person.name.toLowerCase().startsWith(text));

      const rows = [...own.people.values()]
        .filter((person) => withMe || person.user_id !== me)
        .filter((person) =>
          channel === undefined || inChannel === undefined || inside.has(person.user_id) === inChannel
        )
        .filter((person) => person.name.toLowerCase().includes(text) || person.email.toLowerCase().includes(text))
        .sort((one, other) =>
          (sort === 'match'
            ? starts(one) - starts(other)
            : sort === 'active'
            ? Number(other.active) - Number(one.active)
            : sort === 'email'
            ? one.email.localeCompare(other.email)
            : 0) || one.name.localeCompare(other.name)
        );

      return pageOf(descending ? rows.reverse() : rows, { skip, take });
    },

    async beat(here) {
      const person = own.people.get(me);

      if (person) {
        own.people.set(me, { ...person, active: here });
      }
    },

    async messages(channel, { before, take }) {
      return own.messages
        .filter((message) => message.channel === channel && message.parent === null)
        .filter((message) => before === undefined || message.created_at < before)
        .sort((one, other) => other.created_at.localeCompare(one.created_at))
        .slice(0, take)
        .map((message) => ({ ...message }));
    },

    async replies(parent) {
      return own.messages
        .filter((message) => message.parent === parent && message.deleted_at === null)
        .sort((one, other) => one.created_at.localeCompare(other.created_at))
        .map((message) => ({ ...message }));
    },

    async threadSummaries(parents) {
      return parents.flatMap((parent) => {
        const replies = own.messages.filter((message) => message.parent === parent && message.deleted_at === null);
        const last = replies.map(({ created_at }) => created_at).sort().at(-1);

        return last === undefined ? [] : [{ parent, replies: replies.length, last_at: last }];
      });
    },

    async myThreads({ skip, take }) {
      const threads = own.messages.flatMap((first): ThreadRecord[] => {
        const replies = own.messages.filter((message) => message.parent === first.id && message.deleted_at === null);
        const last = replies.map(({ created_at }) => created_at).sort().at(-1);
        const channel = own.channels.find(({ id }) => id === first.channel);
        const takesPart = first.author === me || replies.some(({ author }) => author === me);

        return last === undefined || !channel || !takesPart
          ? []
          : [{
            ...first,
            channel_kind: channel.kind,
            channel_name: channel.name,
            replies: replies.length,
            last_at: last,
          }];
      });

      return threads.sort((one, other) => other.last_at.localeCompare(one.last_at)).slice(skip, skip + take);
    },

    async search({ terms, authors, channels, after, before }, { skip, take }) {
      const has = (text: string, part: string) => text.toLowerCase().includes(part.toLowerCase());
      const nameOf = (author: string | null) => (author === null ? '' : own.people.get(author)?.name ?? '');

      if (terms.length + authors.length === 0 && channels === null && after === undefined && before === undefined) {
        return [];
      }

      return own.messages
        .flatMap((message): FoundMessage[] => {
          const channel = own.channels.find(({ id }) => id === message.channel);
          const readable = channel !== undefined && (channel.kind === 'public' || mine(channel.id) !== undefined);

          const fits = message.deleted_at === null
            && terms.every((term) => has(message.body, term))
            && (authors.length === 0 || authors.some((author) => has(nameOf(message.author), author)))
            && (channels === null || channels.includes(message.channel))
            && (after === undefined || Date.parse(message.created_at) >= Date.parse(after))
            && (before === undefined || Date.parse(message.created_at) < Date.parse(before));

          return readable && fits ? [{ ...message, channel_kind: channel.kind, channel_name: channel.name }] : [];
        })
        .sort((one, other) => other.created_at.localeCompare(one.created_at))
        .slice(skip, skip + take);
    },

    async message(id) {
      return own.messages.find((message) => message.id === id) ?? null;
    },

    async send(channel, body, parent) {
      const stored = channelOf(channel);

      if (!mine(channel)) {
        throw new Error('Only a member of a channel writes in it.');
      }

      const sent = write(channel, me, body, parent);
      // Nobody else is signed in: a made-up colleague answers a direct message (the first of several in it), so
      // something comes back.
      const other = stored.kind === 'direct'
        ? membersOf(channel).find(({ user }) => colleagues.some(({ user_id }) => user_id === user))?.user
        : undefined;

      if (other !== undefined) {
        setTimeout(() => {
          if (own.channels.includes(stored)) {
            write(channel, other, answers[Math.floor(Math.random() * answers.length)] ?? answers[0], parent);
          }
        }, ANSWER_DELAY);
      }

      return sent;
    },

    async editMessage(id, body) {
      const message = messageOf(id);

      if (message.author !== me) {
        throw new Error('Only its author edits a message.');
      }

      Object.assign(message, { body, edited_at: now() });
      tell(message.channel, (watcher) => watcher.onMessageChanged({ ...message }));

      return { ...message };
    },

    async deleteMessage(id) {
      const message = messageOf(id);

      if (message.author !== me) {
        throw new Error('Only its author deletes a message.');
      }

      Object.assign(message, { body: '', deleted_at: now() });
      tell(message.channel, (watcher) => watcher.onMessageChanged({ ...message }));

      return { ...message };
    },

    watchChannel(id, watcher) {
      const watchers = own.watchers.getOrInsertComputed(id, () => new Set());

      watchers.add(watcher);
      setTimeout(() => watchers.has(watcher) && watcher.onListening());

      return () => void watchers.delete(watcher);
    },

    watchMemberships(listener) {
      const listeners = own.membershipListeners.getOrInsertComputed(me, () => new Set());

      listeners.add(listener);

      return () => void listeners.delete(listener);
    },
  };
}
