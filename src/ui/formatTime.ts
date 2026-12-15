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
