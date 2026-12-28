/** @jsxRuntime classic */
/** @jsx h */
import type { VElement } from 'picoui/internal';
import { h } from 'picoui/internal';

import type {
  EntityRecordModel,
  EntityRecordOptions,
  EntityRecordState,
  FormEntry,
} from '../../record/entity-record.js';
import { createEntityRecord, focusAfterSwitch, isSwitch } from '../../record/entity-record.js';
import type { PlacedField, PlacedGrid } from '../../record/placed-fields.js';
import { endsWithGrid } from '../../record/placed-fields.js';
import { iconImages } from '../../shared/icon-images.js';
import type { ViewKit } from '../../shared/view-kit.js';
import { formFieldsView } from '../form/form-fields.js';
import type { Shown } from '../shared/content.js';
import { childOf, createContentPlace } from '../shared/content.js';
import { tags } from '../shared/elements.js';
import { iconOf } from '../shared/icon.js';
import { defineView } from '../shared/view.js';
import { recordParts } from './record-parts.js';
import { showFields } from './value-view.js';

export { entityRecordView };

type EntityRecordProps = { readonly kit: ViewKit<Shown>; readonly options: EntityRecordOptions<Shown> };

/** A record's fields, and in their place its form (see `createEntityRecord()`). */
const entityRecordView = defineView<EntityRecordProps>('record', (element) => {
  const place = createContentPlace(element);
  let props: EntityRecordProps | undefined;
  let model: EntityRecordModel<Shown> | undefined;
  let unfollow: (() => void) | undefined;
  let shown: EntityRecordState<Shown> | undefined;

  const draw = () => {
    const record = model?.state();

    if (props === undefined || model === undefined || record === undefined || record === shown) {
      return;
    }

    const before = shown?.kind;

    shown = record;
    place.show(viewOf(props.kit, record, model));

    if (isSwitch(before, record.kind)) {
      focusAfterSwitch(element);
    }
  };

  return {
    show: (next) => {
      props = next;

      if (model === undefined) {
        model = createEntityRecord(next.kit, next.options);
      } else {
        model.update(next.kit, next.options);
      }

      unfollow ??= model.subscribe(draw);
      draw();
    },
    end: () => {
      unfollow?.();
      unfollow = undefined;
      shown = undefined;
      place.end();
    },
  };
});

const editButton = (label: string, edit: () => void): VElement =>
  h(
    tags.button(),
    { 'data-edit': '', type: 'button', variant: 'primary', size: 'small', onclick: edit },
    iconOf(iconImages.edit),
    label,
  );

const inertIf = (inert: boolean, element: VElement): VElement => ({ ...element, props: { ...element.props, inert } });

function viewOf(
  { texts, data }: ViewKit<Shown>,
  record: EntityRecordState<Shown>,
  model: EntityRecordModel<Shown>,
): Shown {
  switch (record.kind) {
    case 'pending':
      return null;

    case 'missing':
      return h(tags.statusView(), {
        kind: 'not-found',
        heading: texts.kit('notFoundTitle'),
        message: texts.kit('notFoundMessage'),
      });

    case 'fields': {
      const { fields, openTabs, editable } = record;
      const edit = editable ? editButton(texts.kit('edit'), model.edit) : undefined;

      return (
        <div key="fields" class="app-kit__record">
          {recordParts({
            parts: fields,
            openTabs,
            onOpenTab: model.openTab,
            // "Edit" as an entry without a label, so the button is in the values' column.
            showGrid: (grid, last) =>
              showFields(
                grid,
                last && edit !== undefined
                  ? h(tags.descriptionListItem(), { key: 'edit', class: 'app-kit__record-buttons' }, edit)
                  : undefined,
              ),
          })}
          {!endsWithGrid(fields) && edit !== undefined && <div key="edit">{edit}</div>}
        </div>
      );
    }

    case 'form': {
      const { form, parts, openTabs, submitting, formError } = record;

      const submit = (event: Event) => {
        event.preventDefault();
        void model.save();
      };

      const entryOf = ({ item, place }: PlacedField<FormEntry<Shown>>): VElement => {
        if (item.kind === 'value') {
          return (
            <div key={item.key} class="app-kit__record-value" data-place={place} inert={submitting}>
              <span class="app-kit__record-value-label">{item.field.label}</span>
              <div class="app-kit__record-value-body">{childOf(item.field.value)}</div>
            </div>
          );
        }

        const input = inertIf(
          submitting,
          formFieldsView({ form, layout: [item.item], texts, data, inLayout: true }, item.key),
        );

        // A section without a heading passes the form layout on to the field in it.
        return place === 'whole'
          ? input
          : h(
            tags.formSection(),
            { key: `cell:${item.key}`, role: 'presentation', class: 'app-kit__record-cell', 'data-place': place },
            input,
          );
      };

      const buttons = [
        formError !== undefined && h(tags.alert(), { key: 'error', tone: 'danger' }, formError),
        h(
          tags.formActions(),
          { key: 'buttons' },
          h(tags.button(), { variant: 'primary', 'aria-disabled': String(submitting) }, texts.kit('save')),
          h(
            tags.button(),
            { type: 'button', disabled: submitting, onclick: () => void model.cancel() },
            texts.kit('cancel'),
          ),
        ),
      ];

      const showGrid = ({ columns, sections }: PlacedGrid<FormEntry<Shown>>, last: boolean) =>
        h(
          tags.formLayout(),
          { class: 'app-kit__record-layout', labels: 'aside-start', 'data-columns': columns },
          sections.flatMap(({ key, heading, fields }) => {
            const entries = fields.map(entryOf);

            return heading === undefined
              ? entries
              : [h(tags.formSection(), { key: `section:${key}`, heading }, entries)];
          }),
          last && buttons,
        );

      return (
        <form key="form" class="app-kit__record" novalidate onsubmit={submit}>
          {parts.kind === 'own'
            ? <div key="own" inert={submitting}>{childOf(parts.content)}</div>
            : recordParts({ parts: parts.fields, openTabs, onOpenTab: model.openTab, showGrid })}
          {(parts.kind === 'own' || !endsWithGrid(parts.fields)) && h(tags.formLayout(), { key: 'end' }, buttons)}
        </form>
      );
    }
  }
}
