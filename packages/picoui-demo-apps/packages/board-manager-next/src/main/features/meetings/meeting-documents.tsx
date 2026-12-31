import { EntityForm, EntityTable, UploadForm, useData, useList } from 'app-kit';
import type { ViewRecordOf } from 'domain-spec';
import type { ReactElement } from 'react';
import { TbDownload } from 'react-icons/tb';

import { useDialogs } from 'picoui/react';

import { domain } from '../../domain/domain.js';
import type { DocumentId, MeetingId } from '../../domain/ids.js';
import { texts } from '../../shared/texts.js';

export { MeetingDocuments };

/** The files for a meeting. */
function MeetingDocuments({ meeting }: { meeting: MeetingId }): ReactElement {
  const data = useData();
  const dialogs = useDialogs();
  const people = useList(domain.entities.person).records;

  const download = async ({ id, file }: ViewRecordOf<typeof domain.entities.document>) => {
    const url = await data.fileUrl(domain.entities.document, id, 'file');

    if (url === undefined) {
      void dialogs.info({ title: file?.name ?? '', content: texts.noContent });

      return;
    }

    const link = document.createElement('a');

    link.href = url;
    link.download = file?.name ?? '';
    link.click();
  };

  return (
    <EntityTable
      entity={domain.entities.document}
      title={texts.documents}
      subtitle={texts.documentsSubtitle}
      where={{ meeting }}
      sort={[{ by: 'file.uploadedAt', direction: 'desc' }]}
      columns={{
        'file.name': texts.name,
        'file.type': {
          label: texts.type,
          render: ({ file }) => file && fileKind(file),
        },
        'file.size': texts.size,
        'file.uploadedBy': {
          label: texts.uploadedBy,
          render: ({ file }) => people.find(({ id }) => id === file?.uploadedBy)?.name ?? '',
        },
        'file.uploadedAt': texts.uploadedAt,
      }}
      rowActions={[{ label: texts.download, icon: <TbDownload />, onClick: download }]}
      onNew={() =>
        dialogs.form({
          title: texts.uploadDocuments,
          surface: 'drawer',
          width: 'medium',
          content: (
            <UploadForm
              label={texts.documents}
              save={(file) => data.create(domain.entities.document, { meeting, file })}
            />
          ),
          buttons: { confirm: texts.save },
        })}
      onEdit={({ id }) =>
        dialogs.form({
          title: texts.renameDocument,
          content: <DocumentForm id={id} />,
          buttons: { confirm: texts.save },
        })}
      removable
    />
  );
}

/** What a file is, by its name's ending: "PDF"; without one its media type. */
const fileKind = ({ name, type }: { name: string; type: string }): string =>
  /\.(\w+)$/.exec(name)?.[1]?.toUpperCase() ?? type;

/** A document's name. */
function DocumentForm({ id }: { id: DocumentId }) {
  return (
    <EntityForm entity={domain.entities.document} id={id} title={(document) => document?.file?.name ?? ''}>
      {(field) => <field.file.name label={texts.name} />}
    </EntityForm>
  );
}
