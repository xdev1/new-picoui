import type { RecordTabProps } from 'app-kit';
import { EntityForm, EntityTable, FormTab, FormTabs, useNavigateTo, useRecordFlows } from 'app-kit';
import type { ReactElement } from 'react';

import { FormSection, useDialogs } from 'picoui/react';

import { approveMinutes, cancel, markHeld } from '../../domain/actions.js';
import { document, meeting } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { AgendaTab } from '../agenda/agenda-tab.js';
import { MinutesTab } from '../minutes/minutes-tab.js';
import { DocumentForm } from './document-form.js';

export { MeetingForm };

type MeetingProps = RecordTabProps<typeof meeting>;

type MeetingFormProps = Partial<MeetingProps> & {
  /** The board of a new one, which it does not ask for then. */
  board?: string;
};

/** A meeting, shown and edited, with its agenda, its minutes and its documents; without a record, a new one. */
function MeetingForm({ record, board }: MeetingFormProps): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityForm
      entity={meeting}
      id={record?.id}
      fixed={board === undefined ? undefined : { board }}
      title={(each) => each?.title ?? t('newMeeting')}
      actions={[cancel, markHeld, approveMinutes]}
      remove={{ onDone: () => navigateTo(meeting) }}
      onCreated={({ id }) => navigateTo(meeting, id)}
      onCancel={() => navigateTo(meeting)}
    >
      {(field) => (
        <FormTabs>
          <FormTab name="overview" label={t('overview')}>
            <field.board label={t('board')} />
            <field.title label={t('title')} />
            <FormSection heading={t('schedule')}>
              <field.start label={t('start')} />
              <field.end label={t('end')} />
              <field.location label={t('location')} />
            </FormSection>
            {record && (
              <FormSection heading={t('state')}>
                <field.status label={t('status')} />
                <field.minutes label={t('minutes')} />
                <field.items label={t('agendaItems')} />
                <field.sections label={t('sections')} />
                <field.documents label={t('documents')} />
              </FormSection>
            )}
          </FormTab>
          {record && (
            <FormTab name="agenda" label={t('agenda')} modes={['view']}>
              <AgendaTab record={record} />
            </FormTab>
          )}
          {record && (
            <FormTab name="minutes" label={t('minutes')} modes={['view']}>
              <MinutesTab record={record} />
            </FormTab>
          )}
          {record && (
            <FormTab name="documents" label={t('documents')} modes={['view']}>
              <MeetingDocuments record={record} />
            </FormTab>
          )}
        </FormTabs>
      )}
    </EntityForm>
  );
}

function MeetingDocuments({ record }: MeetingProps) {
  const t = useText();
  const dialogs = useDialogs();
  const flows = useRecordFlows();

  return (
    <EntityTable
      entity={document}
      title={t('documents')}
      subtitle={t('meetingDocumentsSubtitle')}
      where={{ meeting: record.id }}
      sort="uploadedAt"
      columns={{
        name: t('name'),
        type: t('type'),
        size: t('size'),
        uploadedBy: t('uploadedBy'),
        uploadedAt: t('uploadedAt'),
      }}
      onNew={() => flows.upload(document, { meeting: record.id })}
      onOpen={(each) => flows.download(each)}
      onEdit={({ id }) =>
        dialogs.form({
          title: t('editDocument'),
          content: <DocumentForm id={id} />,
          buttons: { confirm: t('save') },
        })}
      removable
    />
  );
}
