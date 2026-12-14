import type { TableModel, TableView } from '../state/table-model.js';
import type { Place } from './parts.js';
import type { RowDrag } from './row-drag.js';

export type { ViewContext };

// What every part of the view gets: what to render (`view`, computed once per render), the model its events call, and
// the helpers of the element.
type ViewContext<Row> = {
  view: TableView<Row>;
  model: TableModel<Row>;
  drag: RowDrag;
  // Puts a node of the app (a cell's content, a filter's control) into the tree: the id of its place (a slot,
  // `content-<id>`), which the element fills after the render; a host's slotted content names its slot itself.
  place: Place;
};
