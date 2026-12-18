import { useState } from 'react';

import { FileUpload } from 'picoui/react';

import { fakeUpload } from './fake-upload';

// The React component on the documentation site (`docs/file-upload.mdx`), with the made-up upload; the number of
// finished files below it.

function FileUploadReactExample() {
  const [done, setDone] = useState(0);

  return (
    <>
      <FileUpload
        multiple
        upload={fakeUpload}
        label="Attachments"
        onChange={(items) => setDone(items.filter((item) => item.status === 'done').length)}
      />
      <p>Done: {done}</p>
    </>
  );
}

export { FileUploadReactExample };
