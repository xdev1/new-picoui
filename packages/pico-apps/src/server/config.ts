export { readDataFolder };

/** The folder of the databases: always said, as it has the users' data and no build may touch it. */
function readDataFolder(): string {
  const folder = process.env['PICO_APPS_DATA'];

  if (folder === undefined || folder === '') {
    console.error('Say where the data is, e.g. PICO_APPS_DATA=/var/lib/pico-apps');
    process.exit(1);
  }

  return folder;
}
