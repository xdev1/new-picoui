export type { DialogEntrance, DialogOwner, DialogParts };
export { dialogEnter, dialogOwner, dialogParts };

// What an element built on the dialog (the dialogs' controller, which has one in its shadow root) and the dialog say to
// each other: internal symbols, no entry exports them.

/** An entrance animation: its keyframes on the surface and its duration. */
type DialogEntrance = {
  readonly keyframes: Keyframe[];
  readonly duration: number;
};

/** What the dialog asks the element it is built into. */
type DialogOwner = {
  /** The entrance in place of the dialog's own (the dialogs' spinner drops in); `undefined`: the dialog's. */
  entrance(): DialogEntrance | undefined;
  /** The element the focus goes to when the dialog opens; `null`: the dialog's own rule. */
  initialFocus(): HTMLElement | null;
  /** The user maximized or restored it. */
  maximizedChanged(maximized: boolean): void;
};

/** The parts of its shadow root the owner animates: the surface, the box of its parts, and the body that scrolls. */
type DialogParts = {
  readonly surface: HTMLDialogElement;
  readonly content: HTMLElement;
  readonly body: HTMLElement;
};

/** The dialog's owner (`DialogOwner | null`), set by it. */
const dialogOwner = Symbol('dialogOwner');

/** The dialog's parts (`DialogParts`), to read. */
const dialogParts = Symbol('dialogParts');

/** Plays the entrance again and moves the focus as on opening (a new content of an open dialog). */
const dialogEnter = Symbol('dialogEnter');
