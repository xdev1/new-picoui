import type { AnyEntity } from '../../api/index.js';
import { pathOf } from '../../app/modules.js';
import type { DataState, Watch } from '../../data/data-cache.js';
import { keyText } from '../../data/data-cache.js';
import type { DataQuery } from '../../data/queries.js';
import { listQuery, ownQuery, recordQuery } from '../../data/queries.js';
import { listState, recordState } from '../../data/states.js';
import type { FormDialogOptions } from '../../form/open-form.js';
import { listOptionsOf } from '../../list/entity-list.js';
import type { GroupedRecords } from '../../list/ordered-list.js';
import { watchOrdered } from '../../list/ordered-list.js';
import { createRowSource, ownRequests } from '../../list/row-source.js';
import { recordOptionsOf } from '../../record/entity-record.js';
import { mapLayout, pathOfView } from '../../shared/views.js';
import type { AppKit, RecordFlows, ViewContent } from '../api/index.js';
import { listView } from '../list/entity-list.js';
import { entityRecordView } from '../record/entity-record.js';
import type { Shown } from '../shared/content.js';
import type { AppParts } from './app-parts.js';

export type { KitReader };
export { createKitReader };

/**
 * The app as one component reads it: what a render read is followed until a render no longer reads
 * it.
 */
type KitReader = {
  readonly kit: AppKit;
  /** Around each render. */
  begin(): void;
  end(): void;
  /** The component is gone; its next render follows again. */
  stop(): void;
};

// What a render asked for by its key, which stays the same from render to render.
type Kept = {
  value: unknown;
  isRead: boolean;
  /** Follows a watch from the end of the render on. */
  readonly follow?: () => () => void;
  unfollow?: (() => void) | undefined;
};

/** `appOf` is asked at each use; `changed` when something that was read is another one. */
function createKitReader(appOf: () => Watch<AppParts>, changed: () => void): KitReader {
  const kept = new Map<string, Kept>();
  const parts = () => appOf().state();

  const keep = <T>(key: readonly unknown[], make: () => Omit<Kept, 'isRead'>): T => {
    const text = keyText(key);
    const found = kept.get(text) ?? { ...make(), isRead: true };

    found.isRead = true;
    kept.set(text, found);

    return found.value as T;
  };

  const watched = <T>(key: readonly unknown[], make: () => Watch<T>): T =>
    keep<Watch<T>>(key, () => {
      const watch = make();

      return {
        value: watch,
        follow: () => {
          const before = watch.state();
          const end = watch.subscribe(changed);

          // What changed between the render and now.
          if (watch.state() !== before) {
            changed();
          }

          return end;
        },
      };
    }).state();

  const query = <T>(asked: DataQuery<T>): DataState<T> =>
    watched(['query', ...asked.key], () => parts().kit.cache.watch(asked));

  const pathTo: AppKit['hrefOf'] = (to, id, tab) => pathOf(parts().app, to, id, tab);

  const kit: AppKit = {
    get texts() {
      return parts().kit.texts;
    },
    get changes() {
      return parts().changes;
    },
    get flows() {
      return parts().kit.flows as RecordFlows;
    },
    record: (entity, id) => recordState(query(recordQuery(parts().kit.data, entity, id))),
    list: (entity, asked = {}) => listState(query(listQuery(parts().kit.data, entity, asked))),
    data: (key, load, dependsOn) => query(ownQuery(parts().kit.data, key, load, dependsOn)),
    orderedList: <E extends AnyEntity>(entity: E, { where, group }: Parameters<typeof kit.orderedList<E>>[1]) => {
      const { cache, data, texts } = parts().kit;

      return watched(
        ['ordered', entity.name, where, group, texts.locale],
        () => watchOrdered(cache, data, texts, { entity, where, group, numbered: true }),
      ) as GroupedRecords<E> | undefined;
    },
    dataSource: (key, load, dependsOn) =>
      keep(['source', ...ownQuery(parts().kit.data, key, load as never, dependsOn).key], () => {
        const { cache, data } = parts().kit;
        const requests = ownRequests(data, key, load, dependsOn);

        return { value: createRowSource(cache, () => requests) };
      }),
    entityList: (view) => {
      const options = listOptionsOf<AnyEntity, ViewContent>(view as never);
      const props = { kit: parts().kit, options };
      const node = keep<ReturnType<typeof listView.node>>(
        ['list', options.entity.name, options.where, options.name, options.group],
        () => ({ value: listView.node(props) }),
      );

      node.props = props;

      return node;
    },
    entityRecord: (view) => {
      const options = recordOptionsOf<AnyEntity, ViewContent>(view as never);
      const props = { kit: parts().kit, options };
      const paths = options.fields && mapLayout(options.fields, (view) => [pathOfView(view)]);
      const node = keep<ReturnType<typeof entityRecordView.node>>(
        ['record', options.entity.name, options.id, paths],
        () => ({ value: entityRecordView.node(props) }),
      );

      node.props = props;

      return node;
    },
    hrefOf: (to, id, tab) => {
      const path = pathTo(to, id, tab);

      return path === undefined ? undefined : parts().kit.router.hrefOf(path);
    },
    navigateTo: (to, id, tab) => {
      const path = pathTo(to, id, tab);

      if (path !== undefined) {
        parts().kit.router.navigate(path);
      }
    },
    // Untyped below: the values are those of the source.
    openForm: async (source, options) =>
      (await parts().openForm(source, options as unknown as FormDialogOptions<Shown>)) as never,
  };

  return {
    kit,
    begin: () => kept.forEach((each) => (each.isRead = false)),
    end: () => {
      for (const [key, each] of kept) {
        if (each.isRead) {
          each.unfollow ??= each.follow?.();
        } else {
          each.unfollow?.();
          kept.delete(key);
        }
      }
    },
    stop: () => {
      for (const each of kept.values()) {
        each.unfollow?.();
        each.unfollow = undefined;
      }
    },
  };
}
