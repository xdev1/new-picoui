import { useRef } from 'react';
import { z } from 'zod';

import type { TextFieldElement } from '../../../../main/index.js';
import {
  AutocompleteField,
  ComboField,
  DateField,
  EmailField,
  NumberField,
  SelectField,
  TextareaField,
  TextField,
  useForm,
} from '../../kit/form/index.js';
import type { FileItem, UploadFunction } from '../../kit/upload/index.js';
import { FileUpload } from '../../kit/upload/index.js';
import type {
  AgendaItem,
  AgendaSection,
  Board,
  Meeting,
  MeetingDocument,
  Organization,
  Person,
  Role,
  SuggestPeople,
} from '../domain/index.js';
import { normalizeWebsite, ROLES } from '../domain/index.js';
import { countryOptions } from './lib/countries.js';
import { useTranslate } from './lib/i18n/index.js';
import { Group, Stack } from './ui/layout.js';

export type { MeetingFormValues };
export {
  AgendaItemForm,
  BoardForm,
  DocumentForm,
  MeetingForm,
  MemberForm,
  MinutesForm,
  OrganizationForm,
  PersonForm,
  UploadForm,
};

// The contents of the form dialogs (`dialogs.form`), validated by the kit's form engine (`useForm`, a Zod schema per
// form), not by the browser. Each form is the dialog's form (`DialogForm` of `use-form.tsx`): "OK" runs
// `requestSubmit`, which validates, shows the errors on the inputs and calls `save` (a prop) with the schema's typed
// output; the dialog closes when it is saved, and shows a failed save as its note (the server's message,
// `errorMessage`). The schema gives the rules and the required marks; optional strings default to `''`, so the output
// fits the fake server's values.
// The labels come from the app's i18next (`labels: '<form>'`, `lib/i18n/`; a hook: in a dialog there is no `<form>` of
// the form's own for a factory), the messages from the form engine's catalogs. The fields are the package's, bound by
// the form's bindings (`bind={field.name}`). A field only some dialogs show (the board of a new meeting, the person of a new member) gets a
// second schema, so it is required only there.

type Save<S extends z.ZodType> = (values: z.output<S>) => Promise<void>;

// The upload drawer: the file upload is one field, `files`, by its binding: its value the ids of the uploaded files
// (none: "required"). A failed or unfinished upload keeps "Apply" from saving, shown by the upload itself. "Apply"
// saves the ids; `onChange` gives the caller the items, to discard the uploaded files when the drawer is cancelled.
const uploadSchema = z.object({
  files: z.array(z.string()).min(1),
});

function UploadForm({
  upload,
  save,
  onChange,
}: {
  upload: UploadFunction;
  save: Save<typeof uploadSchema>;
  onChange?: (items: readonly FileItem[]) => void;
}) {
  const { DialogForm, field } = useForm(uploadSchema, {
    labels: 'upload',
    submit: save,
  });

  return (
    <DialogForm>
      <Stack gap="sm">
        <FileUpload bind={field.files} multiple previews upload={upload} onChange={onChange} />
      </Stack>
    </DialogForm>
  );
}

const boardSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().default(''),
});

function BoardForm({
  board,
  save,
}: {
  board?: Board;
  save: Save<typeof boardSchema>;
}) {
  const { DialogForm, field } = useForm(boardSchema, {
    labels: 'board',
    initial: board,
    submit: save,
  });

  return (
    <DialogForm>
      <Stack gap="sm">
        <TextField bind={field.name} />
        <TextareaField rows={3} bind={field.description} />
      </Stack>
    </DialogForm>
  );
}

// Without a fixed board (a new meeting on the meetings page), the board is chosen first: then the board is a field
// too (a second schema, so it is required only there). The date and the time are two fields: the date (`2026-09-15`) and the time
// (`10:00`), the output the fake server's `start` (`2026-09-15T10:00`).
const meetingSchema = z.object({
  boardId: z.string().optional(),
  title: z.string().trim().min(1),
  date: z.string().min(1),
  time: z.string().min(1),
  location: z.string().default(''),
});

const meetingWithBoardSchema = meetingSchema.extend({ boardId: z.string() });

// What the form saves: the date and the time joined into the fake server's `start`.
type MeetingFormValues = Omit<z.output<typeof meetingSchema>, 'date' | 'time'> & { start: string };

// The times of the time select: every quarter of an hour from 7:00 to 20:45, and a meeting's own time if it is
// another one (e.g. 6:30), so it is shown.
const TIMES = Array.from({ length: 56 }, (_, index) => {
  const minutes = 7 * 60 + index * 15;

  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});
const timeOptions = (own: string | undefined) =>
  (own === undefined || TIMES.includes(own) ? TIMES : [...TIMES, own].sort()).map((time) => ({
    value: time,
    label: time,
  }));

function MeetingForm({
  meeting,
  boards,
  save,
}: {
  meeting?: Meeting;
  boards?: readonly Board[];
  save: (values: MeetingFormValues) => Promise<void>;
}) {
  const t = useTranslate();
  const { DialogForm, field } = useForm(
    boards !== undefined ? meetingWithBoardSchema : meetingSchema,
    {
      labels: 'meeting',
      initial: meeting !== undefined
        ? { ...meeting, date: meeting.start.slice(0, 10), time: meeting.start.slice(11, 16) }
        : { boardId: boards?.[0]?.id, location: t('forms.defaultLocation') },
      submit: ({ date, time, ...values }) => save({ ...values, start: `${date}T${time}` }),
    },
  );

  return (
    <DialogForm>
      <Stack gap="sm">
        {boards !== undefined && (
          <SelectField
            options={boards.map((board) => ({
              value: board.id,
              label: board.name,
            }))}
            bind={field.boardId}
          />
        )}
        <TextField bind={field.title} />
        {
          /* The date and the time side by side: the date picker and a combo of the times (typing "14" leaves the
        afternoon). */
        }
        <div className="board-manager__pair">
          <DateField bind={field.date} />
          <ComboField options={timeOptions(meeting?.start.slice(11, 16))} bind={field.time} />
        </div>
        <TextField bind={field.location} />
      </Stack>
    </DialogForm>
  );
}

// The presenter is one of the board's members. The section is one of the agenda's, or none: another section moves the
// item to its end (the table moves it by dragging too). Without sections in the agenda, there is no select.
const agendaItemSchema = z.object({
  title: z.string().trim().min(1),
  sectionId: z.string().default(''),
  presenterId: z.string().default(''),
  duration: z.number().min(5).max(240),
  description: z.string().default(''),
});

function AgendaItemForm({
  item,
  members,
  sections,
  save,
}: {
  item?: AgendaItem;
  members: readonly Person[];
  sections: readonly AgendaSection[];
  save: Save<typeof agendaItemSchema>;
}) {
  const t = useTranslate();
  const { DialogForm, field } = useForm(agendaItemSchema, {
    labels: 'agendaItem',
    initial: item ?? { presenterId: members[0]?.id, duration: 15 },
    submit: save,
  });

  return (
    <DialogForm>
      <Stack gap="sm">
        <TextField bind={field.title} />
        {sections.length > 0 && (
          <SelectField
            placeholder={t('common.none')}
            options={sections.map((section) => ({
              value: section.id,
              label: section.title,
            }))}
            bind={field.sectionId}
          />
        )}
        <SelectField
          placeholder={t('common.none')}
          options={members.map((person) => ({
            value: person.id,
            label: person.name,
          }))}
          bind={field.presenterId}
        />
        <NumberField bind={field.duration} step={5} />
        <TextareaField rows={3} bind={field.description} />
      </Stack>
    </DialogForm>
  );
}

// Nothing to validate: both fields may stay empty.
const minutesSchema = z.object({
  minutes: z.string().default(''),
  decision: z.string().default(''),
});

function MinutesForm({
  item,
  save,
}: {
  item: AgendaItem;
  save: Save<typeof minutesSchema>;
}) {
  const t = useTranslate();
  const { DialogForm, field } = useForm(minutesSchema, {
    labels: 'minutes',
    initial: item,
    submit: save,
  });

  return (
    <DialogForm>
      <Stack gap="sm">
        <TextareaField bind={field.minutes} description={t('forms.minutesDescription')} rows={8} maxRows={24} />
        <TextareaField
          description={t('forms.decisionDescription')}
          rows={3}
          bind={field.decision}
        />
      </Stack>
    </DialogForm>
  );
}

// The name of a document. When the field first gets the focus (the dialog focuses it), only the name without the
// extension is selected, like in a file manager: typing replaces the name and keeps the type.
const documentSchema = z.object({ name: z.string().trim().min(1) });

function DocumentForm({
  document,
  save,
}: {
  document: MeetingDocument;
  save: Save<typeof documentSchema>;
}) {
  const { DialogForm, field } = useForm(documentSchema, {
    labels: 'document',
    initial: document,
    submit: save,
  });
  const focusedRef = useRef(false);

  const selectName = (input: TextFieldElement) => {
    if (!focusedRef.current) {
      focusedRef.current = true;
      const dot = input.value.lastIndexOf('.');

      input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
    }
  };

  return (
    <DialogForm>
      <Stack gap="sm">
        <TextField
          bind={field.name}
          ref={(input) => {
            if (input === null) {
              return;
            }

            const onFocus = () => selectName(input);

            input.addEventListener('focus', onFocus);

            return () => input.removeEventListener('focus', onFocus);
          }}
        />
      </Stack>
    </DialogForm>
  );
}

// A new person may get an organization preset (`organizationId`, on the page of an organization); `organizations` are
// the choices, by name. The name is required, the email required and valid.
const personSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  organizationId: z.string().default(''),
});

function PersonForm({
  person,
  organizationId,
  organizations,
  save,
}: {
  person?: Person;
  organizationId?: string;
  organizations: readonly Organization[];
  save: Save<typeof personSchema>;
}) {
  const t = useTranslate();
  const { DialogForm, field } = useForm(personSchema, {
    labels: 'person',
    initial: person ?? { organizationId },
    submit: save,
  });

  return (
    <DialogForm>
      <Stack gap="sm">
        <TextField bind={field.name} />
        <EmailField bind={field.email} />
        <SelectField
          placeholder={t('common.none')}
          options={organizations.map((organization) => ({
            value: organization.id,
            label: organization.name,
          }))}
          bind={field.organizationId}
        />
      </Stack>
    </DialogForm>
  );
}

// The name is required and unique (ignoring the case; `others`: the other organizations); the address and the website
// are optional. The website may be given without `https://` (the fake server adds it).
function organizationSchema(others: readonly Organization[]) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1)
      .refine(
        (name) => !others.some((other) => other.name.toLowerCase() === name.toLowerCase()),
        'errors.organizationNameTaken',
      ),
    description: z.string().default(''),
    street: z.string().default(''),
    zipCode: z.string().default(''),
    city: z.string().default(''),
    country: z.string().default(''),
    website: z
      .string()
      .refine(
        (value) => normalizeWebsite(value) !== undefined,
        'errors.urlInvalid',
      )
      .default(''),
  });
}

function OrganizationForm({
  organization,
  organizations,
  save,
}: {
  organization?: Organization;
  organizations: readonly Organization[];
  save: Save<ReturnType<typeof organizationSchema>>;
}) {
  const t = useTranslate();
  const others = organizations.filter((other) => other.id !== organization?.id);
  const { DialogForm, field } = useForm(organizationSchema(others), {
    labels: 'organization',
    initial: organization,
    submit: save,
  });

  return (
    <DialogForm>
      <Stack gap="sm">
        <TextField bind={field.name} />
        <TextareaField rows={2} bind={field.description} />
        <TextField bind={field.street} />
        <Group gap="sm" align="start" nowrap>
          <TextField className="board-manager__zip-code" bind={field.zipCode} />
          <TextField className="board-manager__city" bind={field.city} />
        </Group>
        <ComboField placeholder={t('common.none')} options={countryOptions()} bind={field.country} />
        <TextField placeholder="https://www.example.com" bind={field.website} />
      </Stack>
    </DialogForm>
  );
}

// A new member (`people`: those who are not on the board yet, found by `suggest`) or a new role of a member (`role`,
// no person to choose): with people, the person is a field too (a second schema, so it is required only there).
const memberSchema = z.object({
  personId: z.string().optional(),
  role: z.enum(ROLES),
});
const memberWithPersonSchema = memberSchema.extend({ personId: z.string() });

function MemberForm({
  people,
  suggest,
  role,
  save,
}: {
  people?: readonly Person[];
  suggest?: SuggestPeople;
  role?: Role;
  save: Save<typeof memberSchema>;
}) {
  const t = useTranslate();
  const { DialogForm, field } = useForm(
    people !== undefined ? memberWithPersonSchema : memberSchema,
    {
      labels: 'member',
      initial: { role: role ?? 'Member' },
      submit: save,
    },
  );

  return (
    <DialogForm>
      <Stack gap="sm">
        {people !== undefined && suggest !== undefined && (
          // Loaded while typing, like the data table's autocomplete filter: all candidates when the list opens.
          <AutocompleteField
            bind={field.personId}
            minQueryLength={0}
            placeholder={t('forms.memberSearch')}
            load={async (query, signal) =>
              (await suggest(query, people.map((person) => person.id), signal)).map((option) => ({
                value: option.id,
                label: option.name,
                description: option.organization,
              }))}
          />
        )}
        <SelectField
          options={ROLES.map((value) => ({ value, label: t(`roles.${value}`) }))}
          bind={field.role}
        />
      </Stack>
    </DialogForm>
  );
}
