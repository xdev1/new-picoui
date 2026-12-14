import type { UploadFunction } from '@local/picoui/file-upload';

// The examples' upload: nothing is sent, the progress is made up (about two seconds a file), the result a made-up id.
const fakeUpload: UploadFunction = ({ file, signal, onProgress }) =>
  new Promise((resolve, reject) => {
    let progress = 0;

    const timer = setInterval(() => {
      progress = Math.min(1, progress + 0.05 + Math.random() * 0.05);
      onProgress(progress);

      if (progress === 1) {
        clearInterval(timer);
        resolve(`id-${file.name}`);
      }
    }, 100);

    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(signal.reason);
    });
  });

export { fakeUpload };
