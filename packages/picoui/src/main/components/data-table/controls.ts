import { AutocompleteFieldElement } from '../autocomplete-field/autocomplete-field-element.js';
import { ButtonElement } from '../button/button-element.js';
import { CheckboxElement } from '../checkbox/checkbox-element.js';
import { ContextMenuElement } from '../context-menu/context-menu-element.js';
import { DateFieldElement } from '../date-field/date-field-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { NumberFieldElement } from '../number-field/number-field-element.js';
import { PaginationElement } from '../pagination/pagination-element.js';
import { RadioGroupElement } from '../radio-group/radio-group-element.js';
import { SelectFieldElement } from '../select-field/select-field-element.js';
import { createRegistry } from '../shared/registry.js';
import { TextFieldElement } from '../text-field/text-field-element.js';

export { controlTags };

// The table's controls are this package's elements, each registered on first use as a subclass of its own under an
// internal tag (`internal-data-table-button-1`): the app's tags are its own business. They take the theme and the
// texts from the same provider as the table.
const controlTags = {
  button: createRegistry('data-table-button', () => class extends ButtonElement {}),
  menuButton: createRegistry('data-table-menu-button', () => class extends MenuButtonElement {}),
  checkbox: createRegistry('data-table-checkbox', () => class extends CheckboxElement {}),
  contextMenu: createRegistry('data-table-context-menu', () => class extends ContextMenuElement {}),
  textField: createRegistry('data-table-text-field', () => class extends TextFieldElement {}),
  numberField: createRegistry('data-table-number-field', () => class extends NumberFieldElement {}),
  selectField: createRegistry('data-table-select-field', () => class extends SelectFieldElement {}),
  autocompleteField: createRegistry('data-table-autocomplete-field', () => class extends AutocompleteFieldElement {}),
  dateField: createRegistry('data-table-date-field', () => class extends DateFieldElement {}),
  pagination: createRegistry('data-table-pagination', () => class extends PaginationElement {}),
  radioGroup: createRegistry('data-table-radio-group', () => class extends RadioGroupElement {}),
};
