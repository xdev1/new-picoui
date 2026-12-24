import { useState } from 'react';

import { Button, ListDetail, RadioGroup, StatusView } from 'picoui/react';

import type { MessageFilter } from '../../domain/mail.js';
import { messagesOf } from '../../domain/mail.js';
import { accounts, folders, messages } from '../../infra/mail-data.js';
import { appIcons } from '../../shared/icons.js';
import { ListHead } from '../../shared/list-head.js';
import { useStartSelection } from '../../shared/use-start-selection.js';
import { FolderTree } from './folder-tree.js';
import { messageItem } from './message-entry.js';
import { MessageView } from './message-view.js';

export { MailPage };

const filters: readonly { value: MessageFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'starred', label: 'Starred' },
];

// The module "Mail": the accounts' folders on the left, the messages of the chosen one, the chosen message beside them.
function MailPage() {
  const today = Temporal.Now.plainDateISO().toString();
  const [folderId, setFolderId] = useState('work-inbox');
  const [filter, setFilter] = useState<MessageFilter>('all');
  const [text, setText] = useState('');
  const [selected, setSelected, listRef] = useStartSelection('planning');
  const folder = folders.find(({ id }) => id === folderId);
  const shown = messagesOf(messages, folderId, filter, text);
  // Also one that the search or the filter hides: it stays open.
  const message = messages.find(({ id }) => id === selected);

  return (
    <div className="organizer__body" data-panes="list">
      <aside className="organizer__side" aria-label="Folders">
        <Button type="button" variant="primary">
          {appIcons.pencil}
          New message
        </Button>
        <FolderTree
          accounts={accounts}
          folders={folders}
          messages={messages}
          active={folderId}
          onSelect={(id) => {
            setFolderId(id);
            setSelected('');
          }}
        />
      </aside>
      <ListDetail
        ref={listRef}
        className="organizer__list-detail"
        label={folder?.name ?? 'Messages'}
        listWidth="21em"
        items={shown.map((each) => messageItem(each, today))}
        selected={selected}
        onSelect={setSelected}
        top={
          <ListHead
            title={folder?.name ?? ''}
            count={`${shown.length} ${shown.length === 1 ? 'message' : 'messages'}`}
            searchLabel="Search messages"
            text={text}
            onTextChange={setText}
          >
            <RadioGroup
              className="organizer__unlabeled"
              label="Show"
              appearance="segmented"
              options={filters}
              value={filter}
              onChange={(value) => setFilter(value as MessageFilter)}
            />
          </ListHead>
        }
        empty={
          <StatusView
            kind="empty"
            heading="No message selected"
            message="Choose a message in the list to read it here."
          />
        }
      >
        {message !== undefined && <MessageView message={message} />}
      </ListDetail>
    </div>
  );
}
