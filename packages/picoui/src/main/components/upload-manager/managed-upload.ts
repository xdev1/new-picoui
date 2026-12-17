import { FileUploadElement } from '../file-upload/file-upload-element.js';
import { createRegistry } from '../shared/registry.js';

export { ManagedUpload, managedUploadTag };

// The manager's file upload: `goHome` puts it back into its manager when the drawer it is in leaves the page.
class ManagedUpload extends FileUploadElement {
  goHome: (() => void) | null = null;

  // Empties the list, aborting what still uploads (like a form's reset).
  clearFiles(): void {
    this.formResetCallback();
  }

  // Taken off the page with the drawer it is in (after the drawer's slide-out): back to its manager in the same task,
  // so its running uploads go on. Last: it connects the element again.
  override disconnectedCallback(): void {
    super.disconnectedCallback();

    if (!this.isConnected) {
      this.goHome?.();
    }
  }
}

const managedUploadTag = createRegistry('upload-manager-upload', () => ManagedUpload);
