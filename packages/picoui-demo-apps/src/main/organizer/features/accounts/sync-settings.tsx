import {
  Badge,
  Button,
  Checkbox,
  FormActions,
  FormLayout,
  FormSection,
  PasswordField,
  Switch,
  TextField,
} from 'picoui/react';

import type { SyncService } from '../../domain/accounts.js';
import { CalendarDot } from '../../shared/calendar-dot.js';
import { Choice } from './choice.js';

export type { SyncTexts };
export { SyncSettings };

const intervals = [
  { value: '5', label: 'Every 5 minutes' },
  { value: '15', label: 'Every 15 minutes' },
  { value: '60', label: 'Every hour' },
  { value: 'manual', label: 'Only when I ask' },
] as const;

/** The words of what is synchronized: calendars, or address books. */
type SyncTexts = {
  /** The switch's label, e.g. "Synchronize calendars". */
  enable: string;
  /** The server's section, e.g. "Server (CalDAV)". */
  server: string;
  /** The section of what the server has, e.g. "Calendars on the server". */
  found: string;
  /** In place of that list while nothing was found. */
  none: string;
};

type SyncSettingsProps = {
  service: SyncService;
  texts: SyncTexts;
  onChange: (service: SyncService) => void;
  onSearch: () => void;
  onTest: () => void;
  onSave: () => void;
};

// An account's calendars or address books: their server, and which of those it has are synchronized.
function SyncSettings({ service, texts, onChange, onSearch, onTest, onSave }: SyncSettingsProps) {
  const disabled = !service.enabled;
  const toggle = (id: string, enabled: boolean) =>
    onChange({
      ...service,
      collections: service.collections.map((each) => (each.id === id ? { ...each, enabled } : each)),
    });

  return (
    <FormLayout className="organizer__form" labels="aside">
      <Switch
        label={texts.enable}
        checked={service.enabled}
        onChange={(enabled) => onChange({ ...service, enabled })}
      />
      <FormSection heading={texts.server}>
        <TextField
          label="Server address"
          placeholder="https://dav.example.com/"
          defaultValue={service.url}
          disabled={disabled}
        />
        <TextField label="User name" defaultValue={service.user} disabled={disabled} />
        <PasswordField label="Password" defaultValue={service.url === '' ? '' : 'password'} disabled={disabled} />
        <Choice label="Synchronize" options={intervals} start="15" disabled={disabled} />
      </FormSection>
      <FormSection
        heading={texts.found}
        actions={
          <Button type="button" variant="subtle" size="small" disabled={disabled} onClick={onSearch}>
            Search again
          </Button>
        }
      >
        {service.collections.length === 0
          ? <p className="organizer__muted">{texts.none}</p>
          : (
            <ul className="organizer__list">
              {service.collections.map(({ id, name, color, enabled, readOnly }) => (
                <li key={id} className="organizer__calendar">
                  <Checkbox
                    label={name}
                    disabled={disabled}
                    checked={enabled}
                    onChange={(checked) =>
                      toggle(id, checked)}
                  />
                  <span className="organizer__named">
                    {readOnly === true && <Badge appearance="tinted">Read only</Badge>}
                    {color !== undefined && <CalendarDot color={color} />}
                  </span>
                </li>
              ))}
            </ul>
          )}
      </FormSection>
      <FormActions>
        <Button type="button" variant="primary" onClick={onSave}>Save</Button>
        <Button type="button" disabled={disabled} onClick={onTest}>Test connection</Button>
      </FormActions>
    </FormLayout>
  );
}
