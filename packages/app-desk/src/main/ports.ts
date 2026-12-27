import type { AppBackend, AppEvent, AppRecord, CatalogApp } from './apps.js';
import type { EventNotification } from './events.js';
import type { AppPlacement } from './navigation.js';
import type { Profile } from './profiles.js';
import type { UserSettings } from './settings.js';
import type {
  AppAccess,
  Group,
  GroupName,
  InstanceSettings,
  Member,
  MemberStatus,
  NewTenant,
  Page,
  PageQuery,
  Tenant,
  TenantRole,
} from './tenants.js';

export type {
  AuthPort,
  Backend,
  CatalogPort,
  DashboardLayout,
  DashboardPort,
  EventsPort,
  EventWatcher,
  FilesPort,
  GroupsPort,
  MemberQuery,
  MembersPort,
  NavigationPort,
  NewAppRecord,
  NewEvent,
  ProfilesPort,
  Session,
  SettingsPort,
  StoredSettings,
  TenantCounts,
  TenantsPort,
};

/**
 * What the shell asks of its backend: a port per subject, each a set of use cases. The shell knows nothing behind
 * them; an adapter (`infra/`) implements all of them for one backend.
 */
type Backend = {
  auth: AuthPort;
  tenants: TenantsPort;
  members: MembersPort;
  groups: GroupsPort;
  catalog: CatalogPort;
  profiles: ProfilesPort;
  settings: SettingsPort;
  navigation: NavigationPort;
  dashboard: DashboardPort;
  events: EventsPort;
  files: FilesPort;
  /** What the apps run on (`host.backend`): each app has its own ports, and an adapter for each kind. */
  apps: AppBackend;
};

/** Who is signed in. */
type Session = {
  user: {
    id: string;
    email: string;
  };
};

/** The accounts: who is signed in, and their password. A refused request rejects with the reason. */
type AuthPort = {
  /**
   * Tells who is signed in: once at the start (`null`: nobody), then with each sign-in and sign-out. Returns the
   * function that ends it.
   */
  onSession(listener: (session: Session | null) => void): () => void;
  /** Whether an account also signs in by a user name, not only by its email address. */
  userNames: boolean;
  /** `login`: the account's email address, or with `userNames` its user name. */
  signIn(login: string, password: string): Promise<void>;
  /** A new account, signed in at once where the backend asks for no confirmation. */
  signUp(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** Ends the account's sessions on every other device. */
  signOutElsewhere(): Promise<void>;
  /** Whether this is the account's password. */
  checkPassword(email: string, password: string): Promise<boolean>;
  /** A new password for the signed-in account. */
  changePassword(password: string): Promise<void>;
};

/** A tenant's numbers. */
type TenantCounts = {
  members: number;
  administrators: number;
  former: number;
  groups: number;
};

/** The tenants, what each says of itself, and the apps each has installed. */
type TenantsPort = {
  /** The tenants a user is a member of, by their names. */
  list(userId: string): Promise<Tenant[]>;
  /** Whether the signed-in user runs the instance. */
  isOperator(): Promise<boolean>;
  /** How the instance is run. */
  instance(): Promise<InstanceSettings>;
  /**
   * A new tenant with the signed-in user as its first administrator; a taken slug is refused, and a second tenant
   * of an instance with one.
   */
  create(tenant: NewTenant): Promise<void>;
  /** The signed-in user leaves a tenant, a former member then; refused to its only administrator. */
  leave(tenantId: string): Promise<void>;
  counts(tenantId: string): Promise<TenantCounts>;
  /** What a tenant's overview shows beyond what the shell has of it. */
  facts(tenantId: string): Promise<{ created_at: string }>;
  /** Changes what a tenant says of itself: its name, the top bar's texts, its members' defaults. */
  update(
    tenantId: string,
    changes: Partial<
      Pick<Tenant, 'name' | 'headline' | 'subheadline' | 'keep_apps_open' | 'language' | 'region' | 'time_zone'>
    >,
  ): Promise<void>;
  /** The apps a tenant has installed that the signed-in user may use, by their names. */
  apps(tenantId: string): Promise<AppRecord[]>;
  /** Installs an app with the apps it needs. Returns the ids of what was installed. Refused with fixed apps. */
  install(tenantId: string, appId: string): Promise<string[]>;
  /**
   * Uninstalls an app, with the tenant's data and file contents of it; refused while an installed app needs it, and
   * with fixed apps.
   */
  uninstall(tenantId: string, appId: string): Promise<void>;
  /** Who each installed app is for, by the app's id. */
  appAccess(tenantId: string): Promise<Map<string, AppAccess>>;
  /** Says who an installed app is for: every member, or only these groups (and the administrators). */
  setAppAccess(tenantId: string, appId: string, restricted: boolean, groupIds: readonly string[]): Promise<void>;
};

/** Which members a page of them has. */
type MemberQuery = PageQuery<'name' | 'email' | 'role' | 'added' | 'seen'> & {
  /** Only those of this status. */
  status?: MemberStatus | '';
  /** Only those whose name has this text (`query` also reads the email address). */
  name?: string;
  /** Only a group's members. */
  inGroup?: string;
  /** Only the members who are not in this group. */
  outsideGroup?: string;
};

/** A tenant's members and former members. */
type MembersPort = {
  find(tenantId: string, query?: MemberQuery): Promise<Page<Member>>;
  /** Makes the account of an email address a member; a former member is one again. */
  add(tenantId: string, email: string): Promise<void>;
  /** Saves a member's role and the groups they are in, together. */
  save(tenantId: string, userId: string, role: TenantRole, groupIds: readonly string[]): Promise<void>;
  /** Makes members former ones, who reach nothing of the tenant. */
  remove(tenantId: string, userIds: readonly string[]): Promise<void>;
  setRoles(tenantId: string, userIds: readonly string[], role: TenantRole): Promise<void>;
};

/** A tenant's groups of members. */
type GroupsPort = {
  find(tenantId: string, query?: PageQuery<'name' | 'size'>): Promise<Page<Group>>;
  /** The groups a user is in, by their names. */
  ofUser(tenantId: string, userId: string): Promise<GroupName[]>;
  /** A new group; a taken name is refused. */
  create(tenantId: string, name: string): Promise<void>;
  rename(groupId: string, name: string): Promise<void>;
  /** Deletes a group; an app that was only for it stays restricted. */
  delete(groupId: string): Promise<void>;
  /** Puts members of the tenant into a group; one who is in it stays. */
  addMembers(tenantId: string, groupId: string, userIds: readonly string[]): Promise<void>;
  removeMembers(groupId: string, userIds: readonly string[]): Promise<void>;
};

/** An app as it is registered: its manifest's values, the URL of its module, and the ids of the apps it needs. */
type NewAppRecord = AppRecord & { dependencies: readonly string[] };

/** The apps registered in the instance. */
type CatalogPort = {
  /** Every app, by its name. */
  list(): Promise<CatalogApp[]>;
  /** A new app; a taken id is refused, and an app whose needed ones are not registered. */
  register(app: NewAppRecord): Promise<void>;
};

/** What the shell and the apps show of an account. */
type ProfilesPort = {
  load(userId: string): Promise<Profile>;
  saveName(userId: string, name: string): Promise<void>;
  /** A new picture, or none (`null`); what was there before is removed. */
  savePicture(userId: string, file: File | null): Promise<void>;
};

/** A user's settings as they are kept: any of them, and where the user was last in a tenant. */
type StoredSettings = Readonly<Record<string, unknown>> & { last_path?: unknown };

/** The signed-in user's settings of the shell. */
type SettingsPort = {
  /** `null`: the user saved none yet. */
  load(): Promise<StoredSettings | null>;
  save(userId: string, settings: UserSettings): Promise<void>;
  saveLastPath(userId: string, path: string): Promise<void>;
};

/** The apps' places in a tenant's top bar. */
type NavigationPort = {
  /** The tenant's structure, its administrators'. */
  save(tenantId: string, placements: readonly AppPlacement[]): Promise<void>;
  /** The ids of the apps a user pinned in a tenant. */
  pins(tenantId: string, userId: string): Promise<string[]>;
  savePins(tenantId: string, userId: string, appIds: readonly string[]): Promise<void>;
};

/**
 * A user's own choice of the cards of a tenant's dashboard, each card named by its app's id, `/` and its own.
 * Nothing chosen: both lists empty.
 */
type DashboardLayout = {
  /** The cards in the user's order. A card that is not listed comes after them, in the dashboard's own order. */
  cards: readonly string[];
  /** The cards the user does not want to see. */
  hidden: readonly string[];
};

/** The users' own dashboards. */
type DashboardPort = {
  layout(tenantId: string, userId: string): Promise<DashboardLayout>;
  saveLayout(tenantId: string, userId: string, layout: DashboardLayout): Promise<void>;
};

/** What an app tells of. */
type NewEvent = {
  tenantId: string;
  appId: string;
  /** Who did it: the signed-in user. */
  userId: string;
  type: string;
  text: string;
  data: Readonly<Record<string, unknown>>;
  /** The ids of the users it is addressed to. */
  to: readonly string[];
};

/** Who hears of a tenant's new events. */
type EventWatcher = {
  /** An event the user may read was published, by anybody. */
  published(event: AppEvent): void;
  /** Something was addressed to the user. */
  addressed(): void;
};

/** A tenant's events: the log, and what is new in it. */
type EventsPort = {
  /** Keeps an event and addresses it. Returns it as the log has it. */
  publish(event: NewEvent): Promise<AppEvent>;
  /** Tells of a tenant's new events, also other users'. Returns the function that ends it. */
  watch(tenantId: string, userId: string, watcher: EventWatcher): () => void;
  /** A tenant's latest events, the newest first: those of the apps the user may use. */
  latest(tenantId: string, limit: number): Promise<AppEvent[]>;
  /** What was addressed to a user in a tenant, the newest first. */
  notifications(tenantId: string, userId: string, limit: number): Promise<EventNotification[]>;
  markRead(userId: string, eventIds: readonly string[]): Promise<void>;
  /**
   * A tenant's numbers for a user: `unread`, what was addressed to them there and is not read yet; `recent`, the
   * tenant's events since a time, of the apps the user may use.
   */
  numbers(tenantId: string, userId: string, since: string): Promise<{ unread: number; recent: number }>;
};

/** The apps' file contents, each under a tenant, an app and the app's key. */
type FilesPort = {
  /** Stores a new file; a key that is taken is refused. */
  upload(tenantId: string, appId: string, key: string, content: Blob): Promise<void>;
  download(tenantId: string, appId: string, key: string): Promise<Blob>;
  remove(tenantId: string, appId: string, keys: readonly string[]): Promise<void>;
};
