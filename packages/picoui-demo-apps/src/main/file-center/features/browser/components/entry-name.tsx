import { AnchorLink } from '../../../../kit/index.js';
import { appIcons, kindIcon } from '../../../shared/ui/icons.js';
import { folderLink } from '../context.js';
import type { EntryRow } from '../service.js';
import { FavoriteStar } from './favorite.js';

export { EntryName };

type EntryNameProps = {
  row: EntryRow;
  onFavorite: (row: EntryRow, favorite: boolean) => Promise<void>;
};

// The name of an entry with its icon: a folder (filled, in the accent color; a storage with its own icon) is a link
// that opens it. Then its star (`onFavorite`: mark or unmark it).
function EntryName({ row, onFavorite }: EntryNameProps) {
  const favorite = (row.entry === 'folder' ? row.folder.favorite : row.file.favorite) === true;
  const star = <FavoriteStar favorite={favorite} onChange={(next) => onFavorite(row, next)} />;

  return row.entry === 'folder'
    ? (
      <span className="file-center__entry" data-kind="folder">
        <span className="file-center__kind">{row.folder.storage === true ? appIcons.storage : appIcons.folder}</span>
        <AnchorLink {...folderLink(row.id)} className="file-center__truncate file-center__strong">
          {row.name}
        </AnchorLink>
        {star}
      </span>
    )
    : (
      <span className="file-center__entry" data-kind={row.kind}>
        <span className="file-center__kind">{kindIcon(row.kind)}</span>
        <span className="file-center__truncate">{row.name}</span>
        {star}
      </span>
    );
}
