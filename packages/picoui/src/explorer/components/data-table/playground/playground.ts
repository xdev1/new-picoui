import type { DataTableElement } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import { createControls, partOf } from '../../../playground/controls.js';
import { employeesController } from './controller.js';
import { flags, settings } from './data.js';
import './playground.css';

export { DataTablePlayground as PagePlayground };

const markup = /* html */ `
  <div class="data-table-playground">
    <ui-data-table class="data-table-playground__table" page-size="5" data-part="table"></ui-data-table>
    <p class="data-table-playground__chosen">Chosen: <output data-part="chosen">nothing yet</output></p>
  </div>
`;

// The playground of the page "Data table": a table with search, filters, details, editing and actions,
// and above it a control per attribute of the element, so only of its look. What the table is about (its controller)
// stays the same: a control sets an attribute, so the page, the sort, the selection and the filters stay.
// A light DOM element, exported and not registered: the explorer registers it.
class DataTablePlayground extends HTMLElement {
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
    const chosen = partOf<HTMLOutputElement>(this, 'chosen');

    const controls = createControls({
      settings,
      flags,
      onChange: (state) => {
        for (const setting of settings) {
          table.setAttribute(setting.name, state.setting(setting.name));
        }

        table.striped = state.flag('striped');
        table.searchable = state.flag('searchable');
        table.reloadable = state.flag('reloadable');
        table.showTotal = state.flag('show-total');
        // Not an attribute: the app's height, in which only the rows scroll.
        table.toggleAttribute('data-limited', state.flag('limited-height'));
      },
    });

    table.before(controls);
    table.controller = employeesController(table, (text) => {
      chosen.value = text;
    });
  }
}
