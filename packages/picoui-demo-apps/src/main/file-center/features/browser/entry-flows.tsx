import { useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';

import { useDialogs, useToasts } from '../../../kit/dialogs/index.js';
import type { FileDetails, Folder, MediaFile } from '../../domain/index.js';
import { ROOT_ID } from '../../domain/index.js';
import { FavoriteButton } from './components/favorite.js';
import { DownloadButton, FileDetailsView } from './components/file-details.js';
import { FolderDetails } from './components/folder-details.js';
import { errorText } from './confirm-and-run.js';
import { useBrowserService } from './context.js';
import { browserKeys } from './keys.js';
import type { EntryRow } from './service.js';

export { useDownloadFlow, useSetFavoriteFlow, useShowDetailsFlow, useShowFileDetailsFlow };

// The flows that the tables of folders and files share (Files, Recent, Favorites), one hook per use case: marking
// favorites, and the drawer of a folder's or a file's details (with the favorite's button). Every change refreshes all
// reads.

// Marks folders and files as favorites, or unmarks them.
function useSetFavoriteFlow(): (rows: readonly Pick<EntryRow, 'entry' | 'id'>[], favorite: boolean) => Promise<void> {
  const service = useBrowserService();
  const queryClient = useQueryClient();

  return async (rows, favorite) => {
    await service.setFavorite(rows, favorite);
    await queryClient.invalidateQueries({ queryKey: browserKeys.all });
  };
}

// Downloads files, one after the other; `undefined` where there is nothing behind the files (the made-up ones).
function useDownloadFlow(): ((files: readonly Pick<MediaFile, 'id' | 'name'>[]) => Promise<void>) | undefined {
  const { content } = useBrowserService();
  const toasts = useToasts();

  return content === undefined ? undefined : async (files) => {
    try {
      for (const { id, name } of files) {
        saveAs(await content(id), name);
      }
    } catch (error) {
      toasts.error(errorText(error));
    }
  };
}

function saveAs(content: Blob, name: string): void {
  const link = document.createElement('a');

  link.href = URL.createObjectURL(content);
  link.download = name;
  link.click();
  // The browser reads it only after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

// The favorite's button of a details drawer.
function useFavoriteButton(): (entry: 'folder' | 'file', id: string, favorite: boolean | undefined) => ReactElement {
  const setFavorite = useSetFavoriteFlow();

  return (entry, id, favorite) => (
    <FavoriteButton
      favorite={favorite === true}
      onChange={(next) => setFavorite([{ entry, id }], next)}
    />
  );
}

// "Details" of a file: its drawer (the details loaded first), with the favorite's button.
function useShowFileDetailsFlow(folders: readonly Folder[]): (file: MediaFile) => Promise<void> {
  const service = useBrowserService();
  const queryClient = useQueryClient();
  const dialogs = useDialogs();
  const toasts = useToasts();
  const favoriteButton = useFavoriteButton();
  const download = useDownloadFlow();

  return async (file) => {
    using scope = dialogs.scope();
    let details: FileDetails | null;

    try {
      details = await queryClient.fetchQuery({
        queryKey: browserKeys.details(file.id),
        // A query's result is never `undefined`.
        queryFn: async ({ signal }) => await service.details(file.id, signal) ?? null,
      });
    } catch (error) {
      toasts.error(errorText(error));
      return;
    }

    await scope.info({
      surface: 'drawer',
      icon: false,
      title: file.name,
      content: (
        <FileDetailsView
          file={file}
          details={details}
          folders={folders}
          actions={
            <>
              {download !== undefined && <DownloadButton onClick={() => download([file])} />}
              {favoriteButton('file', file.id, file.favorite)}
            </>
          }
        />
      ),
    });
  };
}

// "Details" of a folder or a file: its drawer, with the favorite's button (none for the root).
function useShowDetailsFlow(folders: readonly Folder[]): (row: EntryRow) => Promise<void> {
  const dialogs = useDialogs();
  const favoriteButton = useFavoriteButton();
  const showFileDetails = useShowFileDetailsFlow(folders);

  return async (row) => {
    if (row.entry === 'file') {
      await showFileDetails(row.file);
      return;
    }

    using scope = dialogs.scope();
    await scope.info({
      surface: 'drawer',
      icon: false,
      title: row.name,
      content: (
        <FolderDetails
          folder={row.folder}
          folders={folders}
          items={row.size}
          favorite={row.id === ROOT_ID ? undefined : favoriteButton('folder', row.id, row.folder.favorite)}
        />
      ),
    });
  };
}
