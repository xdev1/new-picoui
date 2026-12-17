import { useQuery } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';

import { AnchorLink } from '../../../../kit/index.js';
import { ROOT_ID } from '../../../domain/index.js';
import { FolderTable } from '../components/folder-table.js';
import { folderLink, useBrowserService } from '../context.js';
import { browserKeys } from '../keys.js';

export { FolderPage };

// A folder's contents: its subfolders first, then its files, in one table. A double click (or the arrow) opens a
// folder, or a file's details. New folders and uploads go into this folder.
function FolderPage() {
  const folderId = useParams({ strict: false }).folderId ?? ROOT_ID;
  const service = useBrowserService();
  const { data: folders } = useQuery({
    queryKey: browserKeys.folders(),
    queryFn: ({ signal }) => service.folders(signal),
  });
  const { data: owners = [] } = useQuery({
    queryKey: browserKeys.owners(),
    queryFn: ({ signal }) => service.owners(signal),
  });
  const folder = folders?.find((candidate) => candidate.id === folderId);

  if (folders === undefined) {
    return <></>;
  }

  if (folder === undefined) {
    return (
      <div className="file-center__column" data-gap="xs">
        <strong>This folder does not exist (anymore).</strong>
        <AnchorLink {...folderLink(ROOT_ID)}>Back to Files</AnchorLink>
      </div>
    );
  }

  // A new table per folder: its page, search and filters start fresh.
  return <FolderTable key={folder.id} folder={folder} folders={folders} owners={owners} />;
}
