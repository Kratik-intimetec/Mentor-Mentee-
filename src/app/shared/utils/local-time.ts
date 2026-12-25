export function formatSessionLocal(startsAtUtc: string, durationMinutes: number): string {
  const date = new Date(startsAtUtc);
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
