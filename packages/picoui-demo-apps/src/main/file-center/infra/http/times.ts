export { localDateTimeOf, startOfDay };

// The server has moments in UTC, the domain local dates and times without a zone.

const pad = (value: number) => String(value).padStart(2, '0');

function localDateTimeOf(moment: string): string {
  const date = new Date(moment);
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** The moment a local day begins (`2026-09-15`), or one that is so many days later. */
function startOfDay(day: string, daysLater = 0): string {
  const date = new Date(`${day}T00:00`);

  date.setDate(date.getDate() + daysLater);

  return date.toISOString();
}
