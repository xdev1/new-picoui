import type { CheckboxGroupElement, DataTableElement, SelectFieldElement } from '../../main/index.js';
// The elements of the table and of the controls (`<ui-data-table>`, `<ui-select-field>`, …).
import '../../main/ui/index.js';

import { employeesController } from './overview/controller.js';
import type { Flag } from './overview/data.js';
import { flags, flagsOn, settings } from './overview/data.js';
import './overview/overview.css';

export { DataTableOverview as PageOverview };

const markup = /* html */ `
  <div class="data-table-overview">
    <div class="data-table-overview__controls" data-part="controls">
      <ui-checkbox-group
        class="data-table-overview__flags"
        label="Options"
        orientation="horizontal"
        data-part="flags"
      ></ui-checkbox-group>
    </div>
    <ui-data-table class="data-table-overview__table" page-size="5" data-part="table"></ui-data-table>
    <p class="data-table-overview__chosen">Chosen: <output data-part="chosen">nothing yet</output></p>
  </div>
`;

// The playground of the page "Data table": a table with search, filters, details, editing and actions,
// and above it a control per attribute of the element, so only of its look (this package's fields). What the table is
// about (its controller) stays the same: a control sets an attribute, so the page, the sort, the selection and the
// filters stay.
// A light DOM element, exported and not registered: the explorer registers it.
class DataTableOverview extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    this.innerHTML = markup;

    const table = partOf<DataTableElement>(this, 'table');
    const flagsGroup = partOf<CheckboxGroupElement>(this, 'flags');

    // A select per setting, before the options: its attribute is the control's label.
    for (const setting of settings) {
      const field = document.createElement('ui-select-field') as SelectFieldElement;

      field.className = 'data-table-overview__select';
      field.label = setting.attribute;
      // No clear button: a setting always has a value.
      field.required = true;
      field.options = setting.values.map((value) => ({ value, label: value }));
      field.value = setting.start;
      field.addEventListener('change', () => table.setAttribute(setting.attribute, field.value));
      table.setAttribute(setting.attribute, setting.start);
      flagsGroup.before(field);
    }

    const applyFlags = () => {
      const isOn = (flag: Flag) => flagsGroup.values.includes(flag);

      table.striped = isOn('striped');
      table.searchable = isOn('searchable');
      table.reloadable = isOn('reloadable');
      table.showTotal = isOn('show-total');
      // Not an attribute: the app's height, in which only the rows scroll.
      table.toggleAttribute('data-limited', isOn('limited-height'));
    };

    flagsGroup.options = flags;
    flagsGroup.values = flagsOn;
    flagsGroup.addEventListener('change', applyFlags);
    applyFlags();

    const chosen = partOf<HTMLOutputElement>(this, 'chosen');

    table.controller = employeesController(table, (text) => {
      chosen.value = text;
    });
  }
}

function partOf<E extends HTMLElement>(root: ParentNode, name: string): E {
  const part = root.querySelector<E>(`[data-part="${name}"]`);

  if (part === null) {
    throw new Error(`The overview has no part "${name}"`);
  }

  return part;
}
