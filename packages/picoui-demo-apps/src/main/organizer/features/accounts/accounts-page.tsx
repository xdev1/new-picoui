import { useState } from 'react';

import type { ListDetailItem, MenuEntry } from 'picoui/react';
import { Avatar, Button, ListDetail, StatusView, useDialogs, useToasts } from 'picoui/react';

import { useAccountSource } from '../../app/sources.js';
import type { Account, AccountPasswords, AccountService } from '../../domain/accounts.js';
import { servicesOf } from '../../domain/accounts.js';
import { appIcons } from '../../shared/icons.js';
import type { AccountTab } from './account-view.js';
import { AccountView } from './account-view.js';
import { AddAccountDialog } from './add-account-dialog.js';
import { serviceLabels } from './service-labels.js';
import { useAccountChange, useAccounts } from './use-accounts.js';

export { AccountsPage };

type AccountActions = {
  makeDefault: (account: Account) => void;
  test: (account: Account) => void;
  remove: (account: Account) => void;
};

// An account's menu: what is done with it without opening its settings, then removing it.
const accountMenu = (account: Account, mail: boolean, actions: AccountActions): readonly MenuEntry[] => [
  {
    items: [
      // One account is the default: it stops being it when another one becomes it.
      ...(account.isDefault
        ? []
        : [{ label: 'Make default', icon: appIcons.star, onSelect: () => actions.makeDefault(account) }]),
      ...(mail
        ? [{ label: 'Test connection', icon: appIcons.plug, onSelect: () => actions.test(account) }]
        : []),
    ],
  },
  {
    items: [{ label: 'Remove', icon: appIcons.trash, danger: true, onSelect: () => actions.remove(account) }],
  },
];

/** An account as an entry of the list: its name, its address, what it is used for, and its menu. */
const accountItem = (
  account: Account,
  services: readonly AccountService[],
  actions: AccountActions,
): ListDetailItem => {
  const used = servicesOf(account)
    .filter((service) => services.includes(service))
    .map((service) => serviceLabels[service])
    .join(', ');

  return {
    id: account.id,
    label: account.name,
    description: `${account.email}, ${used}`,
    menu: accountMenu(account, services.includes('mail') && account.mail.enabled, actions),
    content: (
      <span className="organizer__person">
        <Avatar name={account.name} aria-hidden />
        <span className="organizer__person-text">
          <span className="organizer__ellipsis organizer__strong">{account.name}</span>
          <span className="organizer__ellipsis organizer__muted">{account.email}</span>
          <span className="organizer__ellipsis organizer__muted">{used === '' ? 'Not used' : used}</span>
        </span>
      </span>
    ),
  };
};

// The page "Accounts": the user's accounts, and the settings of the chosen one.
function AccountsPage() {
  const source = useAccountSource();
  const dialogs = useDialogs();
  const toasts = useToasts();
  const change = useAccountChange();
  const { data: accounts = [], error } = useAccounts();
  const [selected, setSelected] = useState('');
  const [tab, setTab] = useState<AccountTab>('general');
  const [adding, setAdding] = useState(false);
  const account = accounts.find(({ id }) => id === selected);

  const save = (saved: Account, passwords: AccountPasswords = {}) =>
    void change(() => source.save(saved, passwords), 'Settings saved');

  const test = (tested: Account, passwords: AccountPasswords) =>
    void change(() => source.test(tested, passwords), 'Connected to both mail servers');

  const remove = async (removed: Account) => {
    const answer = await dialogs.confirm({
      critical: true,
      title: 'Remove account',
      content: `Remove the account "${removed.name}" from this app? Its messages stay on the server.`,
      buttons: { confirm: 'Remove' },
    });

    if (!answer.canceled) {
      setSelected('');
      void change(() => source.remove(removed), 'Account removed');
    }
  };

  const actions: AccountActions = {
    makeDefault: (chosen) => save({ ...chosen, isDefault: true }),
    // Without passwords: the source tests with the saved ones.
    test: (tested) => test(tested, {}),
    remove: (removed) => void remove(removed),
  };

  if (error !== null) {
    return <StatusView kind="error" heading="The accounts could not be loaded" message={error.message} />;
  }

  return (
    <div className="organizer__body" data-panes="1">
      <ListDetail
        className="organizer__list-detail"
        label="Accounts"
        listWidth="19em"
        items={accounts.map((each) => accountItem(each, source.services, actions))}
        selected={selected}
        onSelect={setSelected}
        topContent={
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
        emptyContent={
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
            services={source.services}
            tab={tab}
            onTabChange={setTab}
            onSave={save}
            onTest={test}
            onRemove={() => void remove(account)}
            onDone={(message) => toasts.success(message)}
          />
        )}
      </ListDetail>
      {adding && (
        <AddAccountDialog
          first={accounts.length === 0}
          onClose={() => setAdding(false)}
          onAdd={(added, manual) => {
            setSelected(added.id);
            setTab(manual ? 'mail' : 'general');
          }}
        />
      )}
    </div>
  );
}
