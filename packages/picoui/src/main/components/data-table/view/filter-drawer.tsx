/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { MenuEntry, SavedFilter, SavedFilters } from '../../../index.js';
import { h } from '../../shared/vdom/vdom.js';
import { sameValue } from '../core/filters.js';
import { iconImage } from '../icons.js';
import type { ViewContext } from './context.js';
import { FilterField, filterLabelId } from './filter-fields.js';
import { flag, Icon, IconButton, Tag } from './parts.js';

export { FilterDrawer, FilterRows, filterKeyOwner, firstControlOf, focusFilter, SavedFiltersFooter };

type Props<Row> = { context: ViewContext<Row> };

// The filters in a drawer over the table, at its end edge and as high as it, reaching up over the toolbar's bar and the
// filter pills (the element measures that: its header is on the bar's line). Everything in it is a draft, which
// starts with the applied filters on every opening: Apply (or Enter in a text input) applies it, Cancel (or Escape)
// drops it.
// Its header: "Filters" with the number of filters set in the draft and Clear, then Reset (only while the draft
// differs from the applied filters), Apply and Cancel (a ×, where a drawer's close button is). Below it the filters, a
// label beside each control, in two columns when one would scroll; then the saved filters (when the app stores them).
// Closed, it stays until it is covered up again (`data-closing`): inert, and no longer the drawer for the keys.
function FilterDrawer<Row>({ context }: Props<Row>) {
  const { view } = context;
  const { text, drawer } = view;
  const count = Object.keys(drawer.draft).length;
  const closing = !drawer.isOpen;
  const twoColumns = drawer.twoColumns === true;

  return (
    <section
      class="data-table__drawer"
      aria-label={text('tableFilters', null)}
      data-filter-drawer={flag(!closing)}
      data-closing={flag(closing)}
      data-two-columns={flag(twoColumns)}
      inert={closing}
      aria-hidden={closing ? 'true' : undefined}
    >
      <div class="data-table__drawer-header">
        <span class="data-table__drawer-title" data-active={flag(count > 0)}>
          <Icon name="filterLines" />
          {text('tableFilters', null)}
          {count > 0 && <span class="data-table__badge" aria-hidden="true">{count}</span>}
          {count > 0 && <IconButton icon="eraser" tip={text('tableClear', null)} onclick={() => drawer.load({})} />}
        </span>
        {drawer.isChanged && (
          <IconButton
            icon="rotate"
            tip={text('tableResetFilters', null)}
            onclick={() => drawer.load(view.filters)}
          />
        )}
        {drawer.isChanged && <span class="data-table__divider" />}
        <Tag of="button" class="data-table__apply" type="button" variant="primary" onclick={() => drawer.apply()}>
          <Icon name="check" />
          {text('tableApplyFilters', null)}
        </Tag>
        <IconButton icon="close" tip={text('tableCancelFilters', null)} onclick={() => drawer.close()} />
      </div>
      <FilterRows context={context} twoColumns={twoColumns} />
      {view.settings.savedFilters !== undefined && (
        <SavedFiltersFooter context={context} saved={view.settings.savedFilters} />
      )}
    </section>
  );
}

// The filters, a label beside each control: the drawer's, and the content of the filters' dialog (`filter-dialog.tsx`).
function FilterRows<Row>({ context, twoColumns }: Props<Row> & { twoColumns: boolean }) {
  const { view } = context;
  const { drawer } = view;
  // The first column as long as the second, or one longer.
  const firstColumnSize = Math.ceil(view.filterEntries.length / 2);

  return (
    <div class="data-table__drawer-body">
      {view.filterEntries.map((entry, index) => (
        <div
          key={entry.key}
          class="data-table__filter"
          data-filter-key={entry.key}
          data-column={twoColumns ? (index < firstColumnSize ? '1' : '2') : undefined}
        >
          {/* The label beside the control, with a dot while the filter is set in the draft. */}
          <span id={filterLabelId(view.id, entry.key)} class="data-table__filter-label">
            {entry.label}
            <span
              class="data-table__filter-dot"
              data-set={flag(drawer.draft[entry.key] !== undefined)}
              aria-hidden="true"
            />
          </span>
          <div class="data-table__filter-cell">
            <FilterField context={context} entry={entry} />
          </div>
        </div>
      ))}
    </div>
  );
}

type SavedProps<Row> = Props<Row> & { saved: SavedFilters };

// The bottom row of the drawer with saved filters: their menu at the start, "Save as…" at the end (only while there is
// something to save: not while the draft is empty or equals a saved filter), which becomes a name field with Cancel
// and Save.
function SavedFiltersFooter<Row>({ context, saved }: SavedProps<Row>) {
  const { text, drawer } = context.view;
  const filled = Object.keys(drawer.draft).length > 0;
  const known = saved.items.some((item) => sameValue(item.filters, drawer.draft));
  const saveable = filled && !known;

  if (drawer.saveForm !== undefined) {
    return (
      <div class="data-table__drawer-footer">
        <SaveFilterForm context={context} saved={saved} />
      </div>
    );
  }

  if (!saveable && saved.items.length === 0) {
    return null;
  }

  return (
    <div class="data-table__drawer-footer">
      {saved.items.length > 0 && <SavedFilterMenu context={context} saved={saved} />}
      <span class="data-table__spacer" />
      {saveable && (
        <Tag
          of="button"
          class="data-table__save-filter"
          type="button"
          variant="subtle"
          onclick={(event: Event) => {
            const root = (event.currentTarget as HTMLElement).getRootNode() as ShadowRoot;

            drawer.nameFilter({ name: '', shared: false });
            // Rendered in the microtask before this one; the button, which had the focus, is gone then.
            queueMicrotask(() => root.querySelector<HTMLElement>('.data-table__save-name')?.focus());
          }}
        >
          <Icon name="save" />
          {text('tableSaveFilter', null)}
        </Tag>
      )}
    </div>
  );
}

// The saved filters as a menu button, named after the saved filter the draft equals (else "Saved filters"). A click
// on a name loads it into the draft (Apply applies it, as always); the one the draft equals has the check. A filter
// the user may change (not another user's) has a menu of its own: share or unshare it (with `sharing`), delete it.
function SavedFilterMenu<Row>({ context, saved }: SavedProps<Row>) {
  const { text, drawer } = context.view;
  const filled = Object.keys(drawer.draft).length > 0;
  const current = filled ? saved.items.find((item) => sameValue(item.filters, drawer.draft)) : undefined;

  // The app's answers: a rejection is only logged (the list stays as the app has it).
  const run = (action: () => void | Promise<void>) => {
    void Promise.resolve().then(action).catch((error: unknown) => console.error(error));
  };

  const ownMenuOf = (item: SavedFilter): MenuEntry[] => [
    ...(saved.sharing === true && saved.setShared !== undefined
      ? [{
        label: text('tableShareFilter', null),
        kind: 'checkbox' as const,
        checked: item.shared === true,
        onSelect: () => run(() => saved.setShared?.(item.id, item.shared !== true)),
      }]
      : []),
    {
      label: text('tableDeleteSavedFilter', { name: item.name }),
      icon: iconImage('trash'),
      danger: true,
      onSelect: () => run(() => saved.remove(item.id)),
    },
  ];

  const items: MenuEntry[] = saved.items.map((item) => ({
    label: item.name,
    ...(item === current ? { icon: iconImage('check') } : {}),
    // Someone else's: their name; else whether it is shared.
    ...(item.owner !== undefined
      ? { detail: text('tableFilterOwner', { name: item.owner }) }
      : item.shared === true
      ? { detail: text('tableSharedFilter', null) }
      : {}),
    onSelect: () => drawer.load(item.filters),
    ...(item.removable === false ? {} : { menu: ownMenuOf(item) }),
  }));

  return (
    <Tag of="menuButton" class="data-table__saved-filters" variant="subtle" placement="top-start" items={items}>
      {current?.name ?? text('tableSavedFilters', null)}
    </Tag>
  );
}

// The name of a new saved filter, "Share" (with `sharing`), Cancel and Save. Enter saves the draft, Escape closes the
// field (not the drawer). While it saves, Save turns its icon; a failed save keeps the field and shows the message,
// which the next change removes.
function SaveFilterForm<Row>({ context, saved }: SavedProps<Row>) {
  const { text, drawer } = context.view;
  const form = drawer.saveForm;

  if (form === undefined) {
    return null;
  }

  return (
    <div class="data-table__save-form" data-save-filter-form="">
      <Tag
        of="textField"
        class="data-table__save-name data-table__unlabeled"
        label={text('tableFilterName', null)}
        placeholder={text('tableFilterName', null)}
        readOnly={form.saving}
        defaultValue={form.name}
        oninput={(event: Event) =>
          drawer.nameFilter({ ...form, name: (event.currentTarget as HTMLInputElement).value })}
        onkeydown={(event: KeyboardEvent) => {
          if (event.isComposing) {
            return;
          }

          // Enter and Escape belong to the field: they neither apply nor cancel the drawer.
          if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            void drawer.saveFilter();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            drawer.nameFilter(undefined);
          }
        }}
      />
      {saved.sharing === true && (
        <Tag
          of="checkbox"
          class="data-table__save-share"
          label={text('tableShareFilter', null)}
          checked={form.shared}
          disabled={form.saving}
          onchange={(event: Event) =>
            drawer.nameFilter({ ...form, shared: (event.currentTarget as HTMLInputElement).checked })}
        />
      )}
      <IconButton
        icon="close"
        tip={text('tableCancelSaveFilter', null)}
        variant="secondary"
        onclick={() => drawer.nameFilter(undefined)}
      />
      <IconButton
        icon={form.saving ? 'refresh' : 'check'}
        tip={text('tableConfirmSaveFilter', null)}
        variant="secondary"
        busy={form.saving}
        disabled={form.name.trim() === ''}
        onclick={() => void drawer.saveFilter()}
      />
      {form.error !== undefined && <span role="alert" class="data-table__error">{form.error}</span>}
    </div>
  );
}

// Focuses the control of the filter of `key`, or of the first filter.
function focusFilter(drawer: Element | null, key: string | undefined): void {
  const filters = [...(drawer?.querySelectorAll<HTMLElement>('[data-filter-key]') ?? [])];
  const filter = filters.find((candidate) => candidate.dataset['filterKey'] === key) ?? filters[0];

  firstControlOf(filter ?? null, '[data-filter-control]')?.focus();
}

const focusable = 'input, select, textarea, button, [tabindex]';

// The first control inside `area`: one of the table's own (`own`), else the first focusable element of the app's
// content that is slotted there.
function firstControlOf(area: Element | null, own: string): HTMLElement | null {
  const control = area?.querySelector<HTMLElement>(own);

  if (control != null) {
    return control;
  }

  for (const slot of area?.querySelectorAll('slot') ?? []) {
    for (const element of slot.assignedElements({ flatten: true })) {
      const found = element.matches(focusable) ? element : element.querySelector(focusable);

      if (found instanceof HTMLElement) {
        return found;
      }
    }
  }

  return null;
}

// Whom a key in the drawer belongs to: a popup's or an input's whose list is open (`popup`: it chooses or closes
// there), a text input's (`input`: Enter applies), or the drawer's (`other`). The keys of a field in a shadow root
// come from its host: the path tells where they are.
function filterKeyOwner(event: Event): 'popup' | 'input' | 'other' {
  const path = event.composedPath();
  const target = path[0];

  if (
    path.some((node) => node instanceof HTMLElement && node.hasAttribute('popover'))
    || (target instanceof HTMLElement && target.getAttribute('aria-expanded') === 'true')
  ) {
    return 'popup';
  }

  return target instanceof HTMLInputElement && !target.readOnly && target.type !== 'checkbox' && target.type !== 'radio'
    ? 'input'
    : 'other';
}
