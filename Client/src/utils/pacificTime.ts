export const PACIFIC_TIME_ZONE = 'America/Los_Angeles';

type DateInput = Date | string | number | null | undefined;

const asDate = (value: DateInput): Date | null => {
  if (value == null || value === '') return null;
  // Date-only strings represent calendar dates, not UTC instants.
  if (typeof value === 'string') {
    // These values are calendar dates, not instants. Booking dates are stored
    // as MM/DD/YYYY; date inputs elsewhere commonly use YYYY-MM-DD.
    const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const usDate = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
    const dateOnly = isoDate
      ? [+isoDate[1], +isoDate[2], +isoDate[3]]
      : usDate
        ? [+usDate[3], +usDate[1], +usDate[2]]
        : null;
    if (dateOnly) {
      const [year, month, day] = dateOnly;
      const date = new Date(Date.UTC(year, month - 1, day, 20));
      if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
      return date;
    }
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatPacificDate = (
  value: DateInput,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'numeric', day: 'numeric' },
) => {
  const date = asDate(value);
  return date ? new Intl.DateTimeFormat('en-US', { ...options, timeZone: PACIFIC_TIME_ZONE }).format(date) : '';
};

export const formatPacificDateTime = (
  value: DateInput,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' },
) => {
  const date = asDate(value);
  return date ? new Intl.DateTimeFormat('en-US', { ...options, timeZone: PACIFIC_TIME_ZONE }).format(date) : '';
};

const pacificParts = (date: Date) => new Intl.DateTimeFormat('en-US', {
  timeZone: PACIFIC_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
}).formatToParts(date).reduce<Record<string, string>>((parts, part) => {
  if (part.type !== 'literal') parts[part.type] = part.value;
  return parts;
}, {});

export const getPacificDateKey = (value: DateInput) => {
  const date = asDate(value);
  if (!date) return '';
  const p = pacificParts(date);
  return `${p.year}-${p.month}-${p.day}`;
};

export const toPacificCalendarDate = (value: DateInput) => {
  const key = getPacificDateKey(value);
  if (!key) return null;
  const [year, month, day] = key.split('-').map(Number);
  // Noon UTC keeps this calendar day stable in both Pacific and Indian time.
  return new Date(Date.UTC(year, month - 1, day, 12));
};

export const toPacificDateTimeInput = (value: DateInput) => {
  if (typeof value === 'string') {
    const wallTime = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(value);
    if (wallTime && !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) return wallTime[1];
  }
  const date = asDate(value);
  if (!date) return '';
  const p = pacificParts(date);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};

export const fromPacificDateTimeInput = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return '';
  const [, year, month, day, hour, minute] = match;
  const wanted = Date.UTC(+year, +month - 1, +day, +hour, +minute);
  // Resolve the LA UTC offset for the entered wall time, including DST.
  let instant = wanted;
  for (let i = 0; i < 2; i += 1) {
    const p = pacificParts(new Date(instant));
    const represented = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    instant += wanted - represented;
  }
  return new Date(instant).toISOString();
};
