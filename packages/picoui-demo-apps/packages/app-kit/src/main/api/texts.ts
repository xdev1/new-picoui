export type { AppTexts };

/**
 * The app's English texts, the master of its translations: by flat camelCase keys. Labels have keys of their own
 * parts: `organization` and `organizationPlural` (an entity), `organizationName` (a field), `organizationAddressCity`
 * (a group's field), `meetingStatusPlanned` (a choice's value), `meetingCancel` (an action), `home` (a page),
 * `settingsUsers` (a page below one). Without one, the name made readable. A text with values is a function of them
 * and the locale.
 *
 * Texts that show only where there is one: `boardsSubtitle` (below a module's list's title), `boardMeetingsSubtitle`
 * (a tab's list, `{ title }`), `agendaItemMinutesHelp` (a form field's description), `boardDeleteNote` (what a delete
 * takes along: `{ count }` and the sums of the records' numbers), `meetingCancelQuestion`, `meetingCancelDone` and
 * `meetingCancelKeep` (an action's question and toast, `{ title }`, and the button that does not do it),
 * `meetingUpcomingHelp` and `meetingUpcomingEmpty` (a card's line below its heading, and what it says without records;
 * `ListCard`, by its `textKey`).
 */
type AppTexts = Readonly<Record<string, string | ((params: never, locale: string) => string)>>;
