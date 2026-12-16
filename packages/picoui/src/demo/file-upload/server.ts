export { sendFile };

const TICK_MS = 100;

// A made-up server: the time depends on the file's size. It reports the progress, stops when the signal is aborted,
// like a fetch would, and answers with an id of the file.
async function sendFile(file: File, signal: AbortSignal, onProgress: (fraction: number) => void): Promise<string> {
  const ticks = Math.ceil(Math.min(5000, 1500 + file.size / 500) / TICK_MS);

  for (let tick = 1; tick <= ticks; tick++) {
    await new Promise((resolve) => setTimeout(resolve, TICK_MS));
    signal.throwIfAborted();
    onProgress(tick / ticks);
  }

  return `file-${crypto.randomUUID().slice(0, 8)}`;
}
