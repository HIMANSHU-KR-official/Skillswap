import { MINUTE_MS } from '../engine';

const weekdayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const dateFmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
});

export interface FormattedSlot {
  day: string;
  date: string;
  timeRange: string;
  fullLabel: string;
}

export function formatSlot(startMs: number, durationMin: number): FormattedSlot {
  const endMs = startMs + durationMin * MINUTE_MS;
  const startDate = new Date(startMs);
  const endDate = new Date(endMs);

  const day = weekdayFmt.format(startDate);
  const date = dateFmt.format(startDate);
  const timeRange = `${timeFmt.format(startDate)} - ${timeFmt.format(endDate)}`;

  return {
    day,
    date,
    timeRange,
    fullLabel: `${day} ${date}, ${timeRange}`,
  };
}

export function formatDateTime(timestampMs: number): string {
  const d = new Date(timestampMs);
  return `${weekdayFmt.format(d)} ${dateFmt.format(d)}, ${timeFmt.format(d)}`;
}

export function formatTimeOnly(timestampMs: number): string {
  return timeFmt.format(new Date(timestampMs));
}

export function toDateTimeLocalValue(timestampMs: number): string {
  const d = new Date(timestampMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const min = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}
