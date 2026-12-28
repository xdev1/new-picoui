import type { FormEvent, ReactElement, ReactNode } from 'react';
import { Fragment, useEffect, useRef, useState } from 'react';

import { Alert, Button, DescriptionListItem, FormActions, FormLayout, FormSection, StatusView } from 'picoui/react';

import type { AnyEntity } from '../../api/index.js';
import type { FormModel } from '../../form/form.js';
import type { EntityRecordOptions, FormEntry } from '../../record/entity-record.js';
import { createEntityRecord, focusAfterSwitch, isSwitch, recordOptionsOf } from '../../record/entity-record.js';
import type { PlacedField, PlacedSection } from '../../record/placed-fields.js';
import { endsWithGrid } from '../../record/placed-fields.js';
import type { EntityRecordIn } from '../../shared/typed-views.js';
import { useWatch } from '../data/queries.js';
import { FieldItems } from '../form/form-fields.js';
import { Icon } from '../shared/icons.js';
import { useViewKit } from '../shared/use-view-kit.js';
import { RecordFields } from './record-fields.js';
import { RecordParts } from './record-parts.js';

export type { EntityRecordProps };
export { EntityRecord, RecordView };

/** The entity, the record's id, and its fields; the paths are the entity's. */
type EntityRecordProps<E extends AnyEntity = AnyEntity> = EntityRecordIn<E, ReactNode>;

/**
 * A record's fields as labels and values, and with "Edit" (where the user may) its form in their place, with "Save" and
 * "Cancel". It loads the record, saves it like the dialog of "Edit", and shows it again after each change of it.
 *
 * ```tsx
 * <EntityRecord entity={meeting} id={id} />
 * <EntityRecord entity={meeting} id={id} fields={['title', ['start', 'board']]} />
 * ```
 */
function EntityRecord<E extends AnyEntity>(props: EntityRecordProps<E>): ReactElement | null {
  return <RecordView {...recordOptionsOf(props)} />;
}

/** The same, as the kit's own views describe it. */
function RecordView(options: EntityRecordOptions<ReactNode>): ReactElement | null {
  const kit = useViewKit();
  const [model] = useState(() => createEntityRecord(kit, options));
  const element = useRef<HTMLDivElement>(null);

  model.update(kit, options);

  const record = useWatch(model);
  const { kind } = record;
  const shown = useRef(kind);

  useEffect(() => {
    if (isSwitch(shown.current, kind) && element.current !== null) {
      focusAfterSwitch(element.current);
    }

    shown.current = kind;
  }, [kind]);

  switch (record.kind) {
    case 'pending':
      return null;

    case 'missing':
      return (
        <StatusView
          kind="not-found"
          heading={kit.texts.kit('notFoundTitle')}
          message={kit.texts.kit('notFoundMessage')}
        />
      );

    case 'fields': {
      const { fields, openTabs, editable } = record;

      const edit = editable && (
        <Button data-edit="" type="button" variant="primary" size="small" onClick={model.edit}>
          <Icon name="edit" />
          {kit.texts.kit('edit')}
        </Button>
      );

      return (
        <div ref={element} className="app-kit__record">
          <RecordParts
            parts={fields}
            openTabs={openTabs}
            onOpenTab={model.openTab}
            showGrid={(grid, last) => (
              <RecordFields grid={grid}>
                {/* An entry without a label, so the button is in the values' column. */}
                {last && edit && <DescriptionListItem className="app-kit__record-buttons">{edit}</DescriptionListItem>}
              </RecordFields>
            )}
          />
          {!endsWithGrid(fields) && edit && <div>{edit}</div>}
        </div>
      );
    }

    case 'form': {
      const { form, parts, openTabs, submitting, formError } = record;

      const submit = (event: FormEvent) => {
        event.preventDefault();
        void model.save();
      };

      const buttons = (
        <>
          {formError !== undefined && <Alert tone="danger">{formError}</Alert>}
          <FormActions>
            <Button variant="primary" aria-disabled={submitting}>{kit.texts.kit('save')}</Button>
            <Button type="button" disabled={submitting} onClick={() => void model.cancel()}>
              {kit.texts.kit('cancel')}
            </Button>
          </FormActions>
        </>
      );

      return (
        <div ref={element}>
          <form ref={form.attach} className="app-kit__record" noValidate onSubmit={submit}>
            {parts.kind === 'own' ? <div inert={submitting}>{parts.content}</div> : (
              <RecordParts
                parts={parts.fields}
                openTabs={openTabs}
                onOpenTab={model.openTab}
                showGrid={({ columns, sections }, last) => (
                  <FormLayout className="app-kit__record-layout" labels="aside-start" data-columns={columns}>
                    <fieldset role="presentation" className="app-kit__record-form" inert={submitting}>
                      {sections.map((section) => <EditedSection key={section.key} form={form} section={section} />)}
                    </fieldset>
                    {last && buttons}
                  </FormLayout>
                )}
              />
            )}
            {(parts.kind === 'own' || !endsWithGrid(parts.fields)) && <FormLayout>{buttons}</FormLayout>}
          </form>
        </div>
      );
    }
  }
}

type EditedSectionProps = { form: FormModel; section: PlacedSection<FormEntry<ReactNode>> };

function EditedSection({ form, section: { heading, fields } }: EditedSectionProps): ReactElement {
  const entries = fields.map((field) => <EditedField key={field.item.key} form={form} field={field} />);

  return heading === undefined
    ? <Fragment>{entries}</Fragment>
    : <FormSection heading={heading}>{entries}</FormSection>;
}

type EditedFieldProps = { form: FormModel; field: PlacedField<FormEntry<ReactNode>> };

function EditedField({ form, field: { item, place } }: EditedFieldProps): ReactElement {
  if (item.kind === 'value') {
    return (
      <div className="app-kit__record-value" data-place={place}>
        <span className="app-kit__record-value-label">{item.field.label}</span>
        <div className="app-kit__record-value-body">{item.field.value}</div>
      </div>
    );
  }

  const input = <FieldItems model={form} layout={[item.item]} />;

  // A section without a heading passes the form layout on to the field in it.
  return place === 'whole'
    ? input
    : <FormSection role="presentation" className="app-kit__record-cell" data-place={place}>{input}</FormSection>;
}
