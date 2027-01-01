# API review

Every component's public API, reviewed together, one step at a time, from the simplest to the hardest. What belongs
together (a family, an element with its items) is one step.

- Reviewed: the declaration in `src/main/api/elements/`, and the React and the Vue component (`src/main/react/api/`,
  `src/main/vue/api/`).
- How a step goes: the agent lists the component's whole API (its properties, slots, parts and events) and says what
  it thinks of each (fine, else what it would change, a line each, each change with an example of the app's code
  before and after, which uses every property), then the user says what they think.
- A step is checked once its API is agreed on and its changes are made. Decisions go into the component's `about.md`.

## What to look at

- Names: clear, and the same word for the same thing in every component.
- Properties: none missing, none superfluous, none that does nothing beside another one.
- Types and defaults: what "not set" is, the sets of values, what an invalid value does.
- Attributes: which there are, which are reflected.
- Events: their names, their details, cancelable, bubbling.
- Slots and parts: enough for an app, and nothing internal.
- Accessibility: what the app must give (a label), and what comes by itself.
- React and Vue: the same API, in each one's own way.

## 1. Texts and displays

- [x] Heading, text: `ui-heading`, `ui-text`
- [ ] Badge: `ui-badge`
- [ ] Avatar: `ui-avatar`
- [ ] Meter: `ui-meter`
- [ ] Sparkline: `ui-sparkline`
- [ ] Description list: `ui-description-list`, `ui-description-list-item`
- [ ] Timeline: `ui-timeline`, `ui-timeline-item`

## 2. Layout and surfaces

- [ ] Stack, cluster, center, grid: `ui-stack`, `ui-cluster`, `ui-center`, `ui-grid`
- [ ] Flank: `ui-flank`
- [ ] Columns: `ui-columns`, `ui-column`
- [ ] Card: `ui-card`
- [ ] Page header: `ui-page-header`
- [ ] Form layout, section, actions: `ui-form-layout`, `ui-form-section`, `ui-form-actions`

## 3. Actions and simple interaction

- [ ] Link: `ui-link`
- [ ] Button: `ui-button`
- [ ] Card button: `ui-card-button`
- [ ] Tooltip: `ui-tooltip`
- [ ] Popover: `ui-popover`
- [ ] Alert: `ui-alert`
- [ ] Menu button, context menu (with `MenuEntry`): `ui-menu-button`, `ui-context-menu`
- [ ] Breadcrumb: `ui-breadcrumb`, `ui-breadcrumb-item`
- [ ] Tabs: `ui-tabs`, `ui-tab`, `ui-tab-panel`
- [ ] Pagination: `ui-pagination`
- [ ] Split panel: `ui-split-panel`

## 4. Fields

The text field first: what it decides (the label, the error, the validity, the events) holds for every other field.

- [ ] Text field: `ui-text-field`
- [ ] Textarea, email, password: `ui-textarea-field`, `ui-email-field`, `ui-password-field`
- [ ] Number field: `ui-number-field`
- [ ] Checkbox, switch: `ui-checkbox`, `ui-switch`
- [ ] Checkbox group, radio group: `ui-checkbox-group`, `ui-radio-group`
- [ ] Select, combo, autocomplete: `ui-select-field`, `ui-combo-field`, `ui-autocomplete-field`, `ui-option`
- [ ] Date picker, date field: `ui-date-picker`, `ui-date-field`
- [ ] File upload: `ui-file-upload`

## 5. Screens, navigation and the app's frame

- [ ] App root (with `Theme`, `I18nAdapter`): `ui-app-root`
- [ ] Status view: `ui-status-view`
- [ ] Login: `ui-login`
- [ ] Tree view: `ui-tree-view`
- [ ] List with detail: `ui-list-detail`
- [ ] Quick search: `ui-quick-search`
- [ ] Nav tree: `ui-nav-tree`
- [ ] Top bar: `ui-top-bar`
- [ ] App frame: `ui-app-frame`
- [ ] Cockpit: `ui-cockpit`

## 6. The hardest

- [ ] Toasts: `ToastsController`, `useToasts()`
- [ ] Dialog: `ui-dialog`
- [ ] Dialogs: `DialogsController`, `useDialogs()`, `DialogForm`
- [ ] File picker: `ui-file-picker`, `useFilePicker()`
- [ ] Event calendar: `ui-event-calendar`
- [ ] Data table: `ui-data-table`, `createDataTableController()`, `useDataTableController()`
