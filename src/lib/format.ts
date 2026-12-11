const DAY_MS = 86_400_000;

function utcNoon(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 12, 0, 0);
}

export function php(n: number): string {
  return `₱${n.toLocaleString('en-PH')}`;
}

export function addDays(iso: string, n: number): string {
  return new Date(utcNoon(iso) + n * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((utcNoon(b) - utcNoon(a)) / DAY_MS);
}

export function dateRange(a: string, b: string): string[] {
  if (b < a) return [];
  const count = daysBetween(a, b) + 1;
  const result: string[] = [];
  for (let i = 0; i < count; i += 1) {
    result.push(addDays(a, i));
  }
  return result;
}

export function formatDate(iso: string, opts?: { weekday?: boolean; year?: boolean }): string {
  const d = new Date(utcNoon(iso));
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    ...(opts?.weekday ? { weekday: 'short' } : {}),
    ...(opts?.year ? { year: 'numeric' } : {}),
  }).format(d);
}

export function formatMonthYear(iso: string): string {
  const d = new Date(utcNoon(iso));
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function getWeekday(iso: string): number {
  return new Date(utcNoon(iso)).getUTCDay();
}

export function getDayOfMonth(iso: string): number {
  return Number(iso.slice(8, 10));
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
