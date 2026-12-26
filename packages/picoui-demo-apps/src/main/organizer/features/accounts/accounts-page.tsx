import { useState } from 'react';

import type { ListDetailItem } from 'picoui/react';
import { Button, ListDetail, StatusView, useDialogs, useToasts } from 'picoui/react';

import type { Account } from '../../domain/accounts.js';
import { servicesOf } from '../../domain/accounts.js';
import { accounts as sampleAccounts } from '../../infra/account-data.js';
import { Avatar } from '../../shared/avatar.js';
import { appIcons } from '../../shared/icons.js';
import { useStartSelection } from '../../shared/use-start-selection.js';
import type { AccountTab } from './account-view.js';
import { AccountView } from './account-view.js';
import { AddAccountDialog } from './add-account-dialog.js';
import { serviceLabels } from './service-labels.js';

export { AccountsPage };

/** An account as an entry of the list: its name, its address, and what it is used for. */
const accountItem = (account: Account): ListDetailItem => {
  const used = servicesOf(account).map((service) => serviceLabels[service]).join(', ');

  return {
    id: account.id,
    label: account.name,
    description: `${account.email}, ${used}`,
    content: (
      <span className="organizer__person">
        <Avatar name={account.name} />
        <span className="organizer__person-text">
          <span className="organizer__ellipsis organizer__strong">{account.name}</span>
          <span className="organizer__ellipsis organizer__muted">{account.email}</span>
          <span className="organizer__ellipsis organizer__muted">{used === '' ? 'Not used' : used}</span>
        </span>
      </span>
    ),
  };
};

// The page "Accounts": the user's accounts, and the settings of the chosen one. Nothing is saved: the accounts are
// the page's state, and the other modules keep their made-up data.
function AccountsPage() {
  const dialogs = useDialogs();
  const toasts = useToasts();
  const [accounts, setAccounts] = useState(sampleAccounts);
  const [selected, setSelected, listRef] = useStartSelection('work');
  const [tab, setTab] = useState<AccountTab>('general');
  const [adding, setAdding] = useState(false);
  const account = accounts.find(({ id }) => id === selected);

  const remove = async ({ id, name }: Account) => {
    const answer = await dialogs.confirm({
      critical: true,
      title: 'Remove account',
      content: `Remove the account "${name}" from this app? Its messages, calendars and contacts stay on the server.`,
      buttons: { confirm: 'Remove' },
    });

    if (!answer.canceled) {
      setAccounts((all) => all.filter((each) => each.id !== id));
      setSelected('');
      toasts.success('Account removed');
    }
  };

  return (
    <div className="organizer__body" data-panes="1">
      <ListDetail
        ref={listRef}
        className="organizer__list-detail"
        label="Accounts"
        listWidth="19em"
        items={accounts.map(accountItem)}
        selected={selected}
        onSelect={setSelected}
        top={
          <div className="organizer__list-head">
            <div className="organizer__row">
              <h2 className="organizer__title">Accounts</h2>
              <span className="organizer__muted">
                {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'}
              </span>
            </div>
            <Button type="button" variant="primary" onClick={() => setAdding(true)}>
              {appIcons.plus}
              Add account
            </Button>
          </div>
        }
        empty={
          <StatusView
            kind="empty"
            heading="No account selected"
            message="Choose an account in the list to see its settings, or add one."
          />
        }
      >
        {account !== undefined && (
          <AccountView
            key={account.id}
            account={account}
            isDefault={account.id === accounts[0]?.id}
            tab={tab}
            onTabChange={setTab}
            onChange={(changed) => setAccounts((all) => all.map((each) => (each.id === changed.id ? changed : each)))}
            onRemove={() => void remove(account)}
            onDone={(message) => toasts.success(message)}
          />
        )}
      </ListDetail>
      <AddAccountDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdd={(added, manual) => {
          setAccounts((all) => [...all, added]);
          setSelected(added.id);
          setTab(manual ? 'mail' : 'general');
          toasts.success('Account added');
        }}
      />
    </div>
  );
}
