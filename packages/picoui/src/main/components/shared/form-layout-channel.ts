export type { LabelsPlacement };
export { childrenOfLayout, formSection, labelsOf, labelsOfParent, noLayout, showLabels, syncLabels };

// Where a field's label goes: beside its control (`aside`, in the form layout's label column), aligned to its start
// (`start`) or its end.
type LabelsPlacement = { aside: boolean; start: boolean };

// Outside a form layout: the label above the control.
const noLayout: LabelsPlacement = { aside: false, start: false };

// The field's internal method the form layout calls on its children when the placement changes.
const syncLabels = Symbol('syncLabels');

// The form layout's internal method that gives its placement to a child connected later.
const labelsOf = Symbol('labelsOf');

// The mark of a form section (`FormSectionElement`): like a fieldset, it passes the layout on to its children.
const formSection = Symbol('formSection');

type LabelsOwner = { [labelsOf]: () => LabelsPlacement };

// A section between a form layout and its fields: a `<fieldset>` or a form section, nested as deep as the app likes.
function isSection(element: Element): boolean {
  return element.localName === 'fieldset' || formSection in element;
}

/**
 * The placement of a field's form layout, `noLayout` outside one: only a direct child counts, or a child of sections
 * (`<fieldset>`, form sections) between it and the layout.
 */
function labelsOfParent(host: Element): LabelsPlacement {
  let parent = host.parentElement as (Element & Partial<LabelsOwner>) | null;

  while (parent !== null && isSection(parent)) {
    parent = parent.parentElement;
  }

  return parent?.[labelsOf]?.() ?? noLayout;
}

/** The elements a form layout tells its placement: its children, and the children of its sections, as deep as they go. */
function childrenOfLayout(layout: Element): Element[] {
  return [...layout.children].flatMap((child) => (isSection(child) ? [child, ...childrenOfLayout(child)] : [child]));
}

/**
 * Shows the placement as the field's custom states, which its stylesheet and the layout's follow: `labels-aside` (its
 * label in the label column), `labels-start` (aligned to the start); a checkbox or switch (`ownLabel`: its label after
 * its box) and the form actions only `aside-control` (in the fields' column). A form section has the states of a field,
 * for its own rules. Without custom states (a test's DOM) nothing.
 */
function showLabels(internals: ElementInternals, placement: LabelsPlacement, ownLabel = false): void {
  const states = (internals as Partial<Pick<ElementInternals, 'states'>>).states;

  if (states === undefined) {
    return;
  }

  toggle(states, 'labels-aside', placement.aside && !ownLabel);
  toggle(states, 'labels-start', placement.aside && !ownLabel && placement.start);
  toggle(states, 'aside-control', placement.aside && ownLabel);
}

function toggle(states: CustomStateSet, state: string, on: boolean): void {
  if (on) {
    states.add(state);
  } else {
    states.delete(state);
  }
}
