import { useMemo, useState } from 'react';

import { DialogForm, TreeView } from 'picoui/react';

import type { Folder } from '../../../domain/index.js';
import { ancestorsOf, isEditable, isInside, ROOT_ID } from '../../../domain/index.js';
import { toTreeNodes } from './folder-tree.js';

export { MoveForm };

type MoveFormProps = {
  folders: readonly Folder[];
  current: string;
  /** The ids of the folders being moved. */
  moving: readonly string[];
  save: (targetId: string) => Promise<void>;
};

// The target of a move, as the content of a form dialog: the folder tree, opened at the current folder. The folders
// being moved (and everything inside them) cannot be chosen, nor the current folder (nothing would move), nor what the
// user may only look at; the root ("Files", which holds only the storages) is not in it. "Move" moves (`save`); a refusal shows below the tree.
function MoveForm({ folders, current, moving, save }: MoveFormProps) {
  const [target, setTarget] = useState<string>();
  const [error, setError] = useState<string>();
  // The storages on top, without the root (nothing can be moved into it). The path to the current folder is expanded
  // at first; then the tree keeps what the user expands.
  const nodes = useMemo(
    () =>
      toTreeNodes(
        folders,
        ROOT_ID,
        (id) =>
          id === current || !isEditable(folders, id) || moving.some((folderId) => isInside(folders, id, folderId)),
      ),
    [folders, current, moving],
  );

  const [expanded, setExpanded] = useState<readonly string[]>(
    () => ancestorsOf(folders, current).map((folder) => folder.id),
  );

  return (
    <DialogForm
      confirm={async () => {
        if (target === undefined) {
          setError('Please choose a folder.');
          return { ok: false };
        }

        try {
          await save(target);
          return { ok: true };
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause));
          return { ok: false };
        }
      }}
    >
      <div className="file-center__move-tree">
        <TreeView
          nodes={nodes}
          label="Target folder"
          selected={target ?? ''}
          expanded={expanded}
          onToggle={setExpanded}
          onSelect={(id) => {
            setTarget(id);
            setError(undefined);
          }}
        />
      </div>
      <p
        className="file-center__move-note"
        role={error === undefined ? undefined : 'alert'}
        data-error={error === undefined ? undefined : ''}
      >
        {error ?? (target === undefined
          ? ''
          : `Into: ${ancestorsOf(folders, target).map((folder) => folder.name).join(' › ')}`)}
      </p>
    </DialogForm>
  );
}
