/**
 * Parses an API UTC timestamp. ASP.NET often omits the trailing `Z`; without it,
 * browsers treat the value as local and show the wrong clock time (e.g. IST).
 */
export function parseUtcDate(startsAtUtc: string): Date {
  const raw = (startsAtUtc ?? '').trim();
  if (!raw) {
    return new Date(Number.NaN);
  }

  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(raw);
  return new Date(hasZone ? raw : `${raw}Z`);
}

export function formatSessionLocal(startsAtUtc: string, durationMinutes: number): string {
  const date = parseUtcDate(startsAtUtc);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const datePart = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  }).format(date);

  const timePart = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);

  return `${datePart} • ${timePart} (${durationMinutes} min)`;
}

/** Formats a UTC ISO timestamp for an `<input type="datetime-local">` value. */
export function toDatetimeLocalValue(startsAtUtc: string): string {
  const date = parseUtcDate(startsAtUtc);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const pad = (value: number) => value.toString().padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
