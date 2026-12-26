import { useState } from 'react';

import { Button, DateField, Dialog, FormLayout, Grid, SelectField, TextareaField, TextField } from 'picoui/react';

import { useContactSource } from '../../app/sources.js';
import type { AddressBook, Contact, LabeledValue } from '../../domain/contacts.js';
import { LabeledValues } from './labeled-values.js';
import { useContactChange } from './use-contacts.js';

export { ContactDialog };

const emailLabels = ['Work', 'Private', 'Other'] as const;
const phoneLabels = ['Work', 'Mobile', 'Home', 'Other'] as const;

/** A text as a contact keeps it: left out when empty. */
const optional = <Key extends string>(key: Key, text: string) =>
  (text.trim() === '' ? {} : { [key]: text.trim() }) as { [K in Key]?: string };

/** The values that were entered, without the spaces around them. */
const entered = (values: readonly LabeledValue[]) =>
  values.map(({ label, value }) => ({ label, value: value.trim() })).filter(({ value }) => value !== '');

type ContactDialogProps = {
  /** What the dialog starts with. */
  contact: Contact;
  /** A contact that is not kept yet. */
  isNew: boolean;
  books: readonly AddressBook[];
  /** The dialog is done: `saved` is the contact as it was kept, left out when given up. */
  onClose: (saved?: Contact) => void;
};

// A contact to create or to change. Mounted for one contact: its state starts with it.
function ContactDialog({ contact, isNew, books, onClose }: ContactDialogProps) {
  const source = useContactSource();
  const change = useContactChange();
  const [firstName, setFirstName] = useState(contact.firstName);
  const [lastName, setLastName] = useState(contact.lastName);
  const [company, setCompany] = useState(contact.company ?? '');
  const [role, setRole] = useState(contact.role ?? '');
  const [book, setBook] = useState(contact.book);
  const [emails, setEmails] = useState(contact.emails);
  const [phones, setPhones] = useState(contact.phones);
  const [address, setAddress] = useState(contact.address?.join('\n') ?? '');
  const [birthday, setBirthday] = useState(contact.birthday ?? '');
  const [note, setNote] = useState(contact.note ?? '');
  // After the first try to save, the fields say what is wrong with them.
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  // A contact is someone, or a company.
  const named = `${firstName}${lastName}${company}`.trim() !== '';

  const save = async () => {
    setChecked(true);

    if (!named || busy) {
      return;
    }

    const lines = address.split('\n').map((line) => line.trim()).filter((line) => line !== '');

    const saved: Contact = {
      id: contact.id,
      book,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      emails: entered(emails),
      phones: entered(phones),
      ...optional('company', company),
      ...optional('role', role),
      ...(lines.length === 0 ? {} : { address: lines }),
      ...optional('birthday', birthday),
      ...optional('note', note),
    };

    setBusy(true);

    const done = await change(() => source.save(saved), isNew ? 'Contact created' : 'Contact saved');

    setBusy(false);

    if (done) {
      onClose(saved);
    }
  };

  return (
    <Dialog
      open
      heading={isNew ? 'New contact' : 'Edit contact'}
      width="wide"
      onToggle={(shown) => !shown && onClose()}
      footer={
        <>
          <Button type="button" onClick={() => onClose()}>Cancel</Button>
          <Button type="button" variant="primary" aria-disabled={busy} onClick={() => void save()}>Save</Button>
        </>
      }
    >
      <FormLayout className="organizer__compose">
        <Grid minColumnWidth="18rem">
          <TextField
            label="First name"
            autoFocus
            autoComplete="off"
            value={firstName}
            error={checked && !named ? 'Enter a name or a company.' : ''}
            onChange={setFirstName}
          />
          <TextField label="Last name" value={lastName} onChange={setLastName} />
          <TextField label="Company" value={company} onChange={setCompany} />
          <TextField label="Role" value={role} onChange={setRole} />
        </Grid>
        <SelectField
          className="organizer__choice"
          label="Address book"
          options={books.map(({ id, name }) => ({ value: id, label: name }))}
          required
          value={book}
          onChange={([chosen = book]) => setBook(chosen)}
        />
        <LabeledValues heading="Email" labels={emailLabels} values={emails} email onChange={setEmails} />
        <LabeledValues heading="Phone" labels={phoneLabels} values={phones} onChange={setPhones} />
        <TextareaField
          label="Address"
          description="A line each for the street, the town and the country."
          rows={3}
          maxRows={6}
          value={address}
          onChange={setAddress}
        />
        <DateField label="Birthday" value={birthday} onChange={setBirthday} />
        <TextareaField label="Note" rows={2} maxRows={8} value={note} onChange={setNote} />
      </FormLayout>
    </Dialog>
  );
}
