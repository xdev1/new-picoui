import { ActionForm, useData, useErrorText } from 'app-kit';
import type { ViewRecordOf } from 'domain-spec';
import type { ReactElement } from 'react';

import { Button, useDialogs, useToasts } from 'picoui/react';

import { approveMinutes, cancel, markHeld } from '../../domain/actions.js';
import type { domain } from '../../domain/domain.js';
import { texts } from '../../shared/texts.js';

export { MeetingActions };

type MeetingActionsProps = { meeting: ViewRecordOf<typeof domain.entities.meeting> };

type RunTexts = { label: string; question: string; note: string; done: string };

/** What can be done with a meeting now, a button each. */
function MeetingActions({ meeting: { id, title, can } }: MeetingActionsProps): ReactElement {
  const data = useData();
  const dialogs = useDialogs();
  const toasts = useToasts();
  const errorText = useErrorText();

  const cancelMeeting = async () => {
    const { canceled } = await dialogs.form({
      title: texts.cancelQuestion(title),
      content: (
        <ActionForm action={cancel} id={id}>
          {(field) => <field.reason label={texts.reason} rows={3} />}
        </ActionForm>
      ),
      buttons: { confirm: texts.cancelMeeting, cancel: texts.keep },
    });

    if (!canceled) {
      toasts.success(texts.meetingCancelled(title));
    }
  };

  const run = async (action: typeof markHeld | typeof approveMinutes, { label, question, note, done }: RunTexts) => {
    const { canceled } = await dialogs.confirm({
      title: question,
      content: note,
      buttons: { confirm: label },
    });

    if (canceled) {
      return;
    }

    const result = await data.run(action, id);

    if (result.ok) {
      toasts.success(done);
    } else {
      toasts.error(errorText(result.error));
    }
  };

  const heldTexts = {
    label: texts.markHeld,
    question: texts.markHeldQuestion(title),
    note: texts.markHeldNote,
    done: texts.markedHeld(title),
  };

  const approveTexts = {
    label: texts.approveMinutes,
    question: texts.approveQuestion(title),
    note: texts.approveNote,
    done: texts.approved,
  };

  return (
    <>
      {can.cancel && <Button type="button" size="small" onClick={cancelMeeting}>{texts.cancelMeeting}</Button>}
      {can.markHeld && (
        <Button type="button" size="small" onClick={() => run(markHeld, heldTexts)}>{texts.markHeld}</Button>
      )}
      {can.approveMinutes && (
        <Button type="button" size="small" onClick={() => run(approveMinutes, approveTexts)}>
          {texts.approveMinutes}
        </Button>
      )}
    </>
  );
}
