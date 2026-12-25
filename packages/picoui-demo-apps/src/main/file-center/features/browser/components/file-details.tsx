import type { ReactNode } from 'react';
import { useState } from 'react';

import { Button } from 'picoui/react';

import { useFormat } from '../../../../kit/index.js';
import type { FileDetails, Folder, MediaFile } from '../../../domain/index.js';
import { ancestorsOf } from '../../../domain/index.js';
import { formatSize } from '../../../shared/lib/format.js';
import { appIcons, kindIcon } from '../../../shared/ui/icons.js';
import { DetailsList } from './details-list.js';

export { DownloadButton, FileDetailsView };

// The hue of a file's preview, from its id: the same file, the same colors.
function hueOf(id: string): number {
  let hash = 0;

  for (const char of id) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }

  return hash % 360;
}

type FileDetailsViewProps = {
  file: MediaFile;
  /** `null`: no more is known of it. */
  details: FileDetails | null;
  folders: readonly Folder[];
  /** Its buttons. */
  actions: ReactNode;
};

// The content of a file's drawer: a preview (its kind's icon; a made-up image gets a colored picture), its buttons,
// then its properties and its tags.
function FileDetailsView({ file, details, folders, actions }: FileDetailsViewProps) {
  const format = useFormat();
  const hue = hueOf(file.id);
  const hasPicture = file.kind === 'image' && details !== null;

  return (
    <div className="file-center__column">
      <div
        className="file-center__preview"
        data-kind={hasPicture ? 'image' : undefined}
        // The picture's colors are the file's own: only known here.
        style={hasPicture
          ? { background: `linear-gradient(135deg, hsl(${hue} 70% 62%), hsl(${(hue + 60) % 360} 75% 45%))` }
          : undefined}
      >
        {kindIcon(file.kind, true)}
      </div>
      <div className="file-center__row">{actions}</div>
      {details !== null && <p className="file-center__text">{details.description}</p>}
      <DetailsList
        rows={[
          ['Type', `${file.type} (${file.kind})`],
          ['Size', formatSize(format, file.size)],
          ['Dimensions', details?.dimensions],
          ['Duration', details?.duration],
          ['Folder', ancestorsOf(folders, file.folderId).map((folder) => folder.name).join(' › ')],
          ['Owner', file.owner],
          ['Modified', format.dateTime(file.modified)],
          ['Versions', details?.versions.toString()],
          ['Downloads', details?.downloads.toString()],
          ['Checksum', details?.checksum],
        ]}
      />
      {details !== null && (
        <div className="file-center__tags">
          {details.tags.map((tag) => <span key={tag} className="file-center__tag">{tag}</span>)}
        </div>
      )}
    </div>
  );
}

type DownloadButtonProps = {
  onClick: () => Promise<void>;
};

function DownloadButton({ onClick }: DownloadButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  return (
    <Button
      type="button"
      size="small"
      disabled={isLoading}
      onClick={async () => {
        setIsLoading(true);
        await onClick();
        setIsLoading(false);
      }}
    >
      {appIcons.download}
      Download
    </Button>
  );
}
