export { homeHero };

// The home's hero: a made-up page of a record, of the package's own elements (a page header with a badge and buttons,
// tabs, a form), and a date picker over its corner. A picture, not a form: nothing in it takes the pointer or the
// focus (`inert`), and assistive tech skips it.
const homeHero = /* html */ `
  <div class="ui-explorer__hero" inert aria-hidden="true">
    <div class="ui-explorer__hero-window">
      <ui-page-header heading="Supervisory Board" subheading="Acme Inc. · 12 members">
        <ui-badge slot="badges" tone="success">Active</ui-badge>
        <ui-button slot="actions" type="button">Edit</ui-button>
        <ui-button slot="actions" type="button" variant="primary">New meeting</ui-button>
      </ui-page-header>
      <ui-tabs label="Board">
        <ui-tab value="details">Details</ui-tab>
        <ui-tab value="members">Members</ui-tab>
        <ui-tab value="meetings">Meetings</ui-tab>
        <ui-tab-panel value="details">
          <div class="ui-explorer__hero-form">
            <ui-text-field label="Name" value="Supervisory Board"></ui-text-field>
            <ui-select-field label="Type" value="statutory">
              <ui-option value="statutory">Statutory body</ui-option>
            </ui-select-field>
            <ui-number-field label="Seats" value="12" step="1"></ui-number-field>
            <ui-date-field label="Next meeting" value="2026-12-17"></ui-date-field>
            <ui-checkbox label="Minutes are public" checked></ui-checkbox>
            <ui-switch label="Notify the members" checked></ui-switch>
          </div>
        </ui-tab-panel>
      </ui-tabs>
    </div>
    <ui-date-picker class="ui-explorer__hero-picker" value="2026-12-17"></ui-date-picker>
  </div>
`;
