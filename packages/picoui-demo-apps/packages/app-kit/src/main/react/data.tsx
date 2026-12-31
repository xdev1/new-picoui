import type { Data, WriteError } from 'domain-spec';
import type { DomainEntity, EntityMap, FilterDefinition, PageOf, ViewRecordOf } from 'domain-spec/reading';
import type { ReactElement, ReactNode } from 'react';
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { useI18n } from 'picoui/react/internal';

import type { DataCache, DataState, Watch } from '../data/data-cache.js';
import { createDataCache, keyText } from '../data/data-cache.js';
import { refreshing } from '../data/refreshing.js';
import { addKitStyles } from '../shared/kit-styles.js';
import type { ViewTexts } from '../texts/texts.js';
import { createViewTexts } from '../texts/texts.js';
import type { IncludeOf, ListQuery } from './api.js';

export type { AnyData, DataRootProps, Found };
export { DataRoot, useData, useErrorText, useList, useQuery, useRecord, useToday, useViewData, useViewTexts, useWatch };

/** The data without its types, for what works with any entity. */
type AnyData = {
  readonly domain: Data['domain'];
  find(entity: DomainEntity, query: object, signal?: AbortSignal): Promise<PageOf<DomainEntity>>;
  get(entity: DomainEntity, id: string, options: object, signal?: AbortSignal): Promise<object | undefined>;
  choices(entity: DomainEntity, field: string, query: object, signal?: AbortSignal): ReturnType<Data['choices']>;
} & Pick<Data, 'about' | 'create' | 'update' | 'remove' | 'move' | 'run' | 'upload' | 'discard' | 'fileUrl'>;

type ViewData = { readonly data: Data; readonly any: AnyData; readonly cache: DataCache };

const ViewDataContext = /* @__PURE__ */ createContext<ViewData | undefined>(undefined);

type DataRootProps<M extends EntityMap, X extends FilterDefinition, A extends string> = {
  /** The records as the user sees and changes them. */
  data: Data<M, X, A>;
  children?: ReactNode;
};

/**
 * Where the forms and the tables inside get their data. Belongs around picoui's `AppRoot`, which renders the content of
 * the dialogs.
 *
 * What was loaded is shared by them, and loaded again after each change made by them or by `useData()`.
 */
function DataRoot<M extends EntityMap, X extends FilterDefinition, A extends string>(
  { data, children }: DataRootProps<M, X, A>,
): ReactElement {
  const value = useMemo((): ViewData => {
    const cache = createDataCache();
    // Untyped below: the entities are the app's.
    const followed = refreshing(data as unknown as Data, cache);

    return { data: followed, any: followed as unknown as AnyData, cache };
  }, [data]);

  useLayoutEffect(() => addKitStyles(document), []);
  useEffect(() => value.cache.connect(), [value]);

  return <ViewDataContext value={value}>{children}</ViewDataContext>;
}

function useViewData(): ViewData {
  const value = useContext(ViewDataContext);

  if (value === undefined) {
    throw new Error(
      'app-kit: no data; there is no DataRoot around, or it is inside the AppRoot, which has the dialogs.',
    );
  }

  return value;
}

/** The data of the `DataRoot` around, to change and to ask it: `useData<typeof data>()`. */
function useData<D = Data>(): D {
  return useViewData().data as D;
}

/** The kit's texts in the language of picoui's `AppRoot`. */
function useViewTexts(): ViewTexts {
  const i18n = useI18n();
  const [version, setVersion] = useState(0);

  useEffect(() => i18n?.onChange?.(() => setVersion((count) => count + 1)), [i18n]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another language, another version.
  return useMemo(() => createViewTexts(i18n), [i18n, version]);
}

/** Why a change was refused, as a text: `(error) => toasts.error(errorText(error))`. */
function useErrorText(): (error: WriteError) => string {
  return useViewTexts().error;
}

/** The state of a watch; renders again with each change. */
function useWatch<T>(watch: Watch<T>): T {
  return useSyncExternalStore(watch.subscribe, watch.state);
}

const nothing: Watch<DataState<never>> = {
  state: () => waiting,
  subscribe: () => () => {},
};
const waiting = { data: undefined, isPending: true, error: null } as const;

/** Data by its key, which says all its load depends on; without a key, none yet. */
function useQuery<T>(
  key: readonly unknown[] | undefined,
  load: (data: AnyData, signal: AbortSignal) => Promise<T>,
): DataState<T> {
  const { any, cache } = useViewData();
  const latest = useRef(load);
  const text = key && keyText(key);

  latest.current = load;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the text stands for the key.
  const watch = useMemo(
    () => (key === undefined ? nothing : cache.watch<T>(key, (signal) => latest.current(any, signal))),
    [any, cache, text],
  );

  return useWatch<DataState<T>>(watch);
}

/** `isPending`: it loads the first time; `error`: that failed. */
type Found<T> = { readonly isPending: boolean; readonly error: unknown } & T;

/**
 * The business's day, the same for everybody; `undefined` while it loads. It is asked once and
 * kept.
 */
function useToday(): Found<{ readonly today: Temporal.PlainDate | undefined }> {
  const { data, isPending, error } = useQuery(['about'], (data) => data.about());

  return { today: data?.today, isPending, error };
}

/** The records a query finds, followed: they are loaded again after each change. */
function useList<E extends DomainEntity>(
  entity: E,
  query: ListQuery<E> = {},
): Found<PageOf<E>> {
  const { data, isPending, error } = useQuery(
    ['find', entity.name, query],
    (data, signal) => data.find(entity, query, signal) as Promise<PageOf<E>>,
  );

  return { ...(data ?? { records: [], total: 0, can: { create: false } }), isPending, error };
}

/** A record, followed; `undefined` while it loads, and where there is none. */
function useRecord<E extends DomainEntity>(
  entity: E,
  id: string,
  include: IncludeOf<E> = {},
): Found<{ readonly record: ViewRecordOf<E> | undefined }> {
  const { data, isPending, error } = useQuery(
    ['get', entity.name, id, include],
    async (data, signal) => (await data.get(entity, id, { include }, signal) ?? null) as ViewRecordOf<E> | null,
  );

  return { record: data ?? undefined, isPending, error };
}
