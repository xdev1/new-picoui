import { action, DataError, fields, longText } from 'domain-spec';
import { describe, expect, it, vi } from 'vitest';

import { agendaItem, meeting } from '../../../../domain-spec/src/test/model.js';
import type { FormDialogOptions } from '../../main/form/open-form.js';
import type { FlowsKit } from '../../main/record/flows.js';
import { createRecordFlows } from '../../main/record/flows.js';
import { createTexts } from '../../main/texts/texts.js';

// The flows without React: their content is a text.

const rename = action(agendaItem, 'rename', { params: fields({ title: longText(), reason: longText() }) });

const record = { id: 'a1', version: '1', can: {}, refs: {}, title: 'Budget', duration: 15 };

function setUp() {
  const openForm = vi.fn(async (_source: unknown, _options: FormDialogOptions<string>) => undefined);
  const info = vi.fn(async (_config: object) => {});
  const error = vi.fn();
  const move = vi.fn(async () => {});

  const flows = createRecordFlows({
    texts: createTexts(undefined, {}),
    changes: { move },
    files: undefined,
    dialogs: { info },
    toasts: { error, success: vi.fn() },
    openForm,
    formOf: () => undefined,
    showUpload: () => '',
    showList: ({ entity }: { entity: { name: string } }) => `list of ${entity.name}`,
  } as unknown as FlowsKit<string>);

  return { flows, openForm, info, error, move };
}

describe('the flows of records', () => {
  it('start an action\'s form with the record\'s values of the same names, in the dialog the list says', async () => {
    const { flows, openForm } = setUp();

    await flows.run(rename, [record], { width: 'extraWide', maximizable: true });

    expect(openForm.mock.calls[0]?.[1]).toMatchObject({
      title: 'Rename',
      subtitle: 'Budget',
      initial: { title: 'Budget' },
      width: 'extraWide',
      maximizable: true,
    });
  });

  it('report a move that is refused, and pass it on: the table loads again', async () => {
    const { flows, error, move } = setUp();

    move.mockRejectedValueOnce(new DataError('forbidden'));

    await expect(flows.move(agendaItem, 'a1', { before: 'a2' })).rejects.toThrow();
    expect(error).toHaveBeenCalledWith('You are not allowed to do this.');
  });

  it('show the records of one parent in a drawer', async () => {
    const { flows, info } = setUp();

    await flows.manage(meeting, { board: 'b1' });

    expect(info).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Meetings',
      surface: 'drawer',
      content: 'list of meeting',
      buttons: { ok: 'Close' },
    }));
  });
});
