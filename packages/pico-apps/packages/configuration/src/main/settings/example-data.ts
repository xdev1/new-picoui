export { devices };

// Made up, until the server gives them.
const devices = [
  { id: 'd1', name: 'Firefox on Linux', lastUsed: 'This device' },
  { id: 'd2', name: 'Safari on iPhone', lastUsed: 'Yesterday' },
  { id: 'd3', name: 'Chrome on Windows', lastUsed: '12 days ago' },
] as const;
