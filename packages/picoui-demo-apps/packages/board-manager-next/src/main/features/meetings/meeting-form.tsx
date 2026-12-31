import { EntityForm, FormTab, FormTabs, PathLink, useRouter } from 'app-kit';
import type { ReactElement } from 'react';

import { FormSection } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { BoardId, MeetingId } from '../../domain/ids.js';
import { minutesNames, minutesTones, statusNames, statusTones, texts } from '../../shared/texts.js';
import { AgendaTable } from '../agenda/agenda-table.js';
import { MeetingActions } from './meeting-actions.js';
import { MeetingDocuments } from './meeting-documents.js';
import { MeetingMinutes } from './meeting-minutes.js';

export { MeetingForm };

type MeetingFormProps = {
  /** Without it, a new one. */
  id?: MeetingId | undefined;
  /** The board of a new one, which it does not ask for then. */
  board?: BoardId;
};

/** A meeting, shown and edited, with its agenda, its minutes and its documents; a new one is opened once it is created. */
function MeetingForm({ id, board }: MeetingFormProps): ReactElement {
  const { navigate } = useRouter();

  return (
    <EntityForm
      entity={domain.entities.meeting}
      id={id}
      fixed={board && { board }}
      title={(meeting) => meeting?.title ?? texts.newMeeting}
      actions={(meeting) => <MeetingActions meeting={meeting} />}
      remove={{
        question: ({ title }) => texts.deleteMeeting(title),
        onDone: () => navigate('/meetings'),
      }}
      onCreated={(meeting) => navigate(`/meetings/${meeting.id}`)}
      onCancel={() => navigate('/meetings')}
    >
      {(field) => (
        <FormTabs>
          <FormTab name="overview" label={texts.overview}>
            {board === undefined && (
              <field.board
                label={texts.board}
                show="name"
                renderValue={({ related }) =>
                  related.board && <PathLink to={`/boards/${related.board.id}`}>{related.board.name}</PathLink>}
              />
            )}
            <field.title label={texts.title} />
            <FormSection heading={texts.schedule}>
              <field.start label={texts.start} />
              <field.end label={texts.end} />
              <field.location label={texts.location} />
            </FormSection>
            {id && (
              <FormSection heading={texts.state}>
                <field.status label={texts.status} labels={statusNames} tones={statusTones} />
                <field.status.cancelled.reason label={texts.reason} />
                <field.status.held.minutes label={texts.minutes} labels={minutesNames} tones={minutesTones} />
                <field.items label={texts.agendaItems} />
                <field.sections label={texts.sections} />
                <field.documents label={texts.documents} />
              </FormSection>
            )}
          </FormTab>
          {id && (
            <FormTab name="agenda" label={texts.agenda} modes={['view']}>
              <AgendaTable meeting={id} />
            </FormTab>
          )}
          {id && (
            <FormTab name="minutes" label={texts.minutes} modes={['view']}>
              <MeetingMinutes id={id} />
            </FormTab>
          )}
          {id && (
            <FormTab name="documents" label={texts.documents} modes={['view']}>
              <MeetingDocuments meeting={id} />
            </FormTab>
          )}
        </FormTabs>
      )}
    </EntityForm>
  );
}
