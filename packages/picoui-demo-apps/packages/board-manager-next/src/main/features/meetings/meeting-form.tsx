import type { RecordTabProps } from 'app-kit';
import { EntityForm, EntityList, FormTab, FormTabs, useNavigateTo } from 'app-kit';
import type { ReactElement } from 'react';
import { TbNotes } from 'react-icons/tb';

import { FormSection } from 'picoui/react';

import { approveMinutes, cancel, markHeld, recordMinutes } from '../../domain/actions.js';
import { agendaItem, document, meeting } from '../../domain/entities.js';
import { useText } from '../../shared/texts/use-text.js';
import { MinutesTab } from '../minutes/minutes-tab.js';

export { MeetingForm };

type MeetingProps = RecordTabProps<typeof meeting>;

/** A meeting, shown and edited, with its agenda, its minutes and its documents; without a record, a new one. */
function MeetingForm({ record }: Partial<MeetingProps>): ReactElement {
  const t = useText();
  const navigateTo = useNavigateTo();

  return (
    <EntityForm
      entity={meeting}
      id={record?.id}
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
              <MeetingAgenda record={record} />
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

function MeetingAgenda({ record }: MeetingProps) {
  const t = useText();

  return (
    <EntityList
      entity={agendaItem}
      title={t('agenda')}
      subtitle={t('meetingAgendaSubtitle')}
      where={{ meeting: record.id }}
      fixed={{ meeting: record.id }}
      columns={['title', 'presenter', 'duration', 'recorded']}
      group="section"
      numbered
      sum="duration"
      detail={['description', 'minutes', 'decision']}
      actions={[{ action: recordMinutes, icon: <TbNotes />, width: 'extraWide', maximizable: true }]}
    />
  );
}

function MeetingDocuments({ record }: MeetingProps) {
  const t = useText();

  return (
    <EntityList
      entity={document}
      title={t('documents')}
      subtitle={t('meetingDocumentsSubtitle')}
      where={{ meeting: record.id }}
      fixed={{ meeting: record.id }}
      columns={['name', 'type', 'size', 'uploadedBy', 'uploadedAt']}
      sort="uploadedAt"
    />
  );
}
