// -------------------------------------------------------------------
// # Scroll lock
// -------------------------------------------------------------------

export { lockBackgroundScroll, unlockBackgroundScroll };

// Lock background scrolling while a modal dialog is open, reserving the scrollbar's
// width so hiding it doesn't shift the page. Ref-counted in case dialogs overlap.
let scrollLockCount = 0;
let restoreOverflow = '';
let restorePaddingRight = '';

function lockBackgroundScroll(): void {
  if (scrollLockCount++ > 0) {
    return;
  }
  const root = document.documentElement;
  const scrollbarWidth = window.innerWidth - root.clientWidth;
  restoreOverflow = root.style.overflow;
  restorePaddingRight = root.style.paddingRight;
  root.style.overflow = 'hidden';
  if (scrollbarWidth > 0) {
    root.style.paddingRight = `${scrollbarWidth}px`;
  }
}

function unlockBackgroundScroll(): void {
  if (--scrollLockCount > 0) {
    return;
  }
  scrollLockCount = 0;
  const root = document.documentElement;
  root.style.overflow = restoreOverflow;
  root.style.paddingRight = restorePaddingRight;
}
