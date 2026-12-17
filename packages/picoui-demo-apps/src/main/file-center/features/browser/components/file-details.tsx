import type { ReactNode } from 'react';

import { useFormat } from '../../../../kit/index.js';
import type { FileDetails as Details, Folder, MediaFile } from '../../../domain/index.js';
import { ancestorsOf } from '../../../domain/index.js';
import { formatSize } from '../../../shared/lib/format.js';
import { kindIcon } from '../../../shared/ui/icons.js';
import { DetailsList } from './details-list.js';

export { FileDetails };

// The hue of a file's preview, from its id: the same file, the same colors.
function hueOf(id: string): number {
  let hash = 0;

  for (const char of id) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }

  return hash % 360;
}

type FileDetailsProps = {
  file: MediaFile;
  details: Details;
  folders: readonly Folder[];
  favorite?: ReactNode;
};

// The content of a file's drawer: a preview (made up: there is no real content behind the files; an image gets a
// colored picture, every other kind its icon), the favorite's button (`favorite`), then its properties and its tags.
function FileDetails({ file, details, folders, favorite }: FileDetailsProps) {
  const format = useFormat();
  const hue = hueOf(file.id);

  return (
    <div className="file-center__column">
      <div
        className="file-center__preview"
        data-kind={file.kind}
        // The picture's colors are the file's own: only known here.
        style={file.kind === 'image'
          ? { background: `linear-gradient(135deg, hsl(${hue} 70% 62%), hsl(${(hue + 60) % 360} 75% 45%))` }
          : undefined}
      >
        {kindIcon(file.kind, true)}
      </div>
      {favorite !== undefined && <div>{favorite}</div>}
      <p className="file-center__text">{details.description}</p>
      <DetailsList
        rows={[
          ['Type', `${file.type} (${file.kind})`],
          ['Size', formatSize(format, file.size)],
          ['Dimensions', details.dimensions],
          ['Duration', details.duration],
          ['Folder', ancestorsOf(folders, file.folderId).map((folder) => folder.name).join(' › ')],
          ['Owner', file.owner],
          ['Modified', format.dateTime(file.modified)],
          ['Versions', String(details.versions)],
          ['Downloads', String(details.downloads)],
          ['Checksum', details.checksum],
        ]}
      />
      <div className="file-center__tags">
        {details.tags.map((tag) => <span key={tag} className="file-center__tag">{tag}</span>)}
      </div>
    </div>
  );
}
