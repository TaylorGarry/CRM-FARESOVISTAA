import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getPacificDateKey, toPacificCalendarDate } from '../../utils/pacificTime';

const API_BASE: string = import.meta.env.VITE_API_URL || 'https://orca-app-woafk.ondigitalocean.app/api';
const getAuthToken = (): string => localStorage.getItem('auth_token') || '';

interface RawBooking {
  _id: string;
  pnr?: string;
  customer_name?: string;
  from?: string;
  destination?: string;
  departure_date?: string;
  booking_status?: string;
  createdAt?: string;
  add_date?: string;
  assign_department?: string;
  [key: string]: unknown;
}

interface Booking {
  id: string;
  pnr: string;
  customer: string;
  from: string;
  destination: string;
  departure: Date | null;
  departureRaw: string;
  status: string;
  created: Date | null;
  department: string;
  amount: number;
  mco: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PACIFIC_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });

const parseDeparture = (value?: string): Date | null => {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  if (us) return new Date(Number(us[3]), Number(us[1]) - 1, Number(us[2]));
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  const [y, m, day] = PACIFIC_DAY.format(d).split('-').map(Number);
  return new Date(y, m - 1, day);
};

const parseDate = (value?: string): Date | null => {
  if (!value) return null;
  return toPacificCalendarDate(value);
};

const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const sameDay = (a: Date, b: Date) => toKey(a) === toKey(b);

const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

const STATUS_COLORS: Record<string, string> = {
  'New Booking with Mileage': '#4226a6',
  'Exchanged': '#547a8c',
  'Exchange with Credit': '#af6464',
  'Work Done Charge MCO': '#675473',
  'Under Agent Follow up': '#72667a',
  'Exchange Not Permitted for Refund': '#537e4e',
  'Withdrawal limit Exceed': '#30b589',
  'Decline for HK': '#932525',
  'Decline for MILES': '#9c7799',
  'Changes Denied by AL': '#097eec',
  'CCD on AL': '#00ffe1',
  'Seats Not Available': '#738d53',
  'Add Remark': '#2b2083',
};
const cleanStatus = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
const STATUS_LOOKUP = new Map(Object.entries(STATUS_COLORS).map(([name, color]) => [cleanStatus(name), color]));

const statusColor = (status: string) => {
  const s = cleanStatus(status);
  const own = STATUS_LOOKUP.get(s);
  if (own) return own;
  if (/(cancel|declin|fail|refund|void)/.test(s)) return '#DC2626';
  if (/(confirm|ticket|issued|complete|success|charged)/.test(s)) return '#059669';
  if (/(new)/.test(s)) return '#0284C7';
  return '#F59E0B';
};

const AMOUNT_FIELDS = ['total_amount', 'total', 'amount', 'total_price', 'grand_total', 'totalAmount', 'price'];
const pickAmount = (b: RawBooking): number => {
  for (const key of AMOUNT_FIELDS) {
    const n = parseFloat(String(b[key] ?? '').replace(/,/g, ''));
    if (Number.isFinite(n)) return n;
  }
  return 0;
};

const MCO_FIELDS = ['mco_amount', 'mco', 'mcoAmount', 'total_mco', 'mco_total', 'mcoTotal', 'mco_charge'];
const toNumber = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string') return null;
  const clean = v.replace(/[$,\s]/g, '');
  if (!clean) return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
};
const mcoKeys = (b: RawBooking): string[] => [...MCO_FIELDS, ...Object.keys(b).filter((k) => /mco/i.test(k))];
const pickMco = (b: RawBooking): number => {
  for (const key of mcoKeys(b)) {
    const n = toNumber(b[key]);
    if (n !== null) return n;
  }
  return 0;
};
const fmtMoney = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const toBooking = (b: RawBooking): Booking => ({
  id: String(b._id),
  pnr: b.pnr || '',
  customer: b.customer_name || '',
  from: b.from || '',
  destination: b.destination || '',
  departure: parseDeparture(b.departure_date),
  departureRaw: String(b.departure_date ?? ''),
  status: (b.booking_status || 'Unknown').trim(),
  created: parseDate(b.add_date) || parseDate(b.createdAt),
  department: (b.assign_department || '').trim() || 'Unassigned',
  amount: pickAmount(b),
  mco: pickMco(b),
});

interface DashboardPageData { data: Booking[]; total: number; page: number; totalPages: number }
interface DashboardDayData {
  created: DashboardPageData;
  departures: DashboardPageData;
  calendar: { created: Array<{ date: string; count: number }>; departures: Array<{ date: string; count: number }> };
  createdByMonth: Array<{ month: string; count: number }>;
}

const useDashboardData = (date: string, period: Scope, createdPage: number, departurePage: number, limit: number) => {
  const [data, setData] = useState<DashboardDayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const aggregateCache = useRef(new Map<string, Pick<DashboardDayData, 'calendar' | 'createdByMonth'>>());

  useEffect(() => {
    let active = true;
    setLoading(true);
    const token = getAuthToken();
    const aggregateKey = date.slice(0, 7);
    const cachedAggregates = aggregateCache.current.get(aggregateKey);
    const query = new URLSearchParams({
      date,
      period,
      createdPage: String(createdPage),
      departurePage: String(departurePage),
      limit: String(limit),
      includeAggregates: String(!cachedAggregates),
    });
    fetch(`${API_BASE}/bookings/dashboard-data?${query}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok || !json?.success) throw new Error(json?.message || 'Could not load dashboard data');
        if (!active) return;
        const aggregates = json.calendar && json.createdByMonth
          ? { calendar: json.calendar, createdByMonth: json.createdByMonth }
          : aggregateCache.current.get(aggregateKey);
        if (json.calendar && json.createdByMonth) aggregateCache.current.set(aggregateKey, aggregates!);
        setData({
          created: { ...json.created, data: (json.created?.data || []).map(toBooking) },
          departures: { ...json.departures, data: (json.departures?.data || []).map(toBooking) },
          calendar: aggregates?.calendar || { created: [], departures: [] },
          createdByMonth: aggregates?.createdByMonth || [],
        });
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Could not load dashboard data');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [date, period, createdPage, departurePage, limit]);

  return { data, loading, error };
};

const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const todayKey = () => getPacificDateKey(new Date());

const addDays = (key: string, n: number) => {
  const d = fromKey(key);
  return toKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
};
const monthCells = (y: number, m: number): (Date | null)[] => [
  ...Array.from({ length: new Date(y, m, 1).getDay() }, () => null),
  ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1)),
];

const countText = (n: number, word: string) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;
const bookedEarly = (b: Booking) => {
  if (!b.created || !b.departure) return '—';
  const dayNumber = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((dayNumber(b.departure) - dayNumber(b.created)) / 86_400_000);
  if (days === 0) return 'Same day';
  return days > 0 ? `${countText(days, 'day')} before` : `${countText(-days, 'day')} after`;
};

const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(() => window.innerWidth);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
};

const CARD = 'rounded-lg bg-white border border-gray-200 shadow-sm';
const ARROW =
  'shrink-0 h-9 grid place-items-center rounded-md border border-gray-300 bg-white text-[18px] leading-none text-black/70 hover:bg-gray-50 cursor-pointer';

const THEME = {
  green: {
    solid: 'bg-[rgb(97,118,101)] border-[rgb(97,118,101)] !text-white',
    soft: 'bg-[rgb(97,118,101)]/10 text-[rgb(75,94,79)] font-semibold',
    text: 'text-[rgb(75,94,79)]',
  },
  blue: {
    solid: 'bg-[rgb(97,118,101)] border-[rgb(97,118,101)] !text-white',
    soft: 'bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] font-semibold',
    text: 'text-[rgb(97,118,101)]',
  },
};
type ThemeName = keyof typeof THEME;

const DayPicker: React.FC<{
  value: string;
  onChange: (v: string) => void;
  theme?: ThemeName;
  alignRight?: boolean;
  tight?: boolean;
}> = ({ value, onChange, theme = 'green', alignRight = false, tight = false }) => {
  const selected = fromKey(value);
  const today = fromKey(todayKey());
  const t = THEME[theme];
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const y = view.getFullYear();
  const m = view.getMonth();
  const years = Array.from({ length: 12 }, (_, i) => today.getFullYear() - 6 + i);
  if (!years.includes(y)) years.push(y);
  years.sort((a, b) => a - b);
  const selClass = 'h-8 text-[13px] text-black/70 border border-gray-300 rounded-md px-1 bg-white outline-none';

  const pick = (key: string) => {
    onChange(key);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative flex items-center gap-1.5">
      <button type="button" aria-label="Previous day" onClick={() => pick(addDays(value, -1))} className={`${ARROW} ${tight ? 'w-7' : 'w-9'}`}>‹</button>
      <button
        type="button"
        onClick={() => {
          setView(new Date(selected.getFullYear(), selected.getMonth(), 1));
          setOpen((o) => !o);
        }}
        className={`flex-1 min-w-0 inline-flex items-center justify-center h-9 text-[13px] font-semibold text-black whitespace-nowrap border border-gray-300 rounded-md bg-white hover:bg-gray-50 cursor-pointer ${tight ? 'gap-1 px-1' : 'gap-2 px-2.5'}`}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {fmtDate(selected)}
        <svg className="w-4 h-4 shrink-0 text-black/60" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </button>
      <button type="button" aria-label="Next day" onClick={() => pick(addDays(value, 1))} className={`${ARROW} ${tight ? 'w-7' : 'w-9'}`}>›</button>

      {open && (
        <div
          role="dialog"
          aria-label="Choose date"
          className={`absolute top-full mt-1 z-50 w-[272px] rounded-lg border border-gray-200 bg-white shadow-lg p-3 ${alignRight ? 'right-0' : 'left-0'}`}
        >
          <div className="flex items-center justify-between gap-1 mb-2">
            <button type="button" aria-label="Previous month" onClick={() => setView(new Date(y, m - 1, 1))} className={`${ARROW} w-9`}>‹</button>
            <div className="flex items-center gap-1">
              <select value={m} onChange={(e) => setView(new Date(y, Number(e.target.value), 1))} className={selClass} aria-label="Month">
                {MONTHS.map((mm, i) => <option key={mm} value={i}>{mm}</option>)}
              </select>
              <select value={y} onChange={(e) => setView(new Date(Number(e.target.value), m, 1))} className={selClass} aria-label="Year">
                {years.map((yy) => <option key={yy} value={yy}>{yy}</option>)}
              </select>
            </div>
            <button type="button" aria-label="Next month" onClick={() => setView(new Date(y, m + 1, 1))} className={`${ARROW} w-9`}>›</button>
          </div>

          <div className="grid grid-cols-7 gap-y-0.5 text-center text-[13px]">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1 font-semibold text-black/60">{d}</div>
            ))}
            {monthCells(y, m).map((d, i) =>
              !d ? (
                <div key={`e-${i}`} />
              ) : (
                <button
                  key={toKey(d)}
                  type="button"
                  onClick={() => pick(toKey(d))}
                  className={`h-8 rounded-md cursor-pointer ${
                    sameDay(d, selected) ? `${t.solid} font-semibold` : sameDay(d, today) ? t.soft : 'text-black hover:bg-gray-100'
                  }`}
                >
                  {d.getDate()}
                </button>
              )
            )}
          </div>

          <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-200 text-[13px]">
            <button type="button" onClick={() => pick(todayKey())} className={`${t.text} font-medium hover:underline cursor-pointer`}>Today</button>
            <button type="button" onClick={() => setOpen(false)} className="text-black/60 hover:underline cursor-pointer">Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------- New Screenshot-Style Server Pagination ---------- */
const ServerPagination: React.FC<{
  page: number;
  total: number;
  totalPages: number;
  limit: number;
  onPage: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  label: string;
  loading: boolean;
}> = ({ page, total, totalPages, limit, onPage, onLimitChange, label, loading }) => {
  if (total <= 0) return null;

  const safeTotalPages = Math.max(1, totalPages);

  // Build a clean window of page numbers (with ellipsis if many pages)
  const getPageNumbers = (): (number | '…')[] => {
    if (safeTotalPages <= 7) {
      return Array.from({ length: safeTotalPages }, (_, i) => i + 1);
    }
    const pages: (number | '…')[] = [1];
    const start = Math.max(2, page - 1);
    const end = Math.min(safeTotalPages - 1, page + 1);
    if (start > 2) pages.push('…');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < safeTotalPages - 1) pages.push('…');
    pages.push(safeTotalPages);
    return pages;
  };

  return (
    <nav
      aria-label={label}
      className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-5 py-3.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 shadow-sm"
    >
      {/* Left: Showing X to Y of Z records */}
      <span className="font-medium">
        Showing{' '}
        <span className="font-semibold">
          {total === 0 ? 0 : (page - 1) * limit + 1}
        </span>{' '}
        to{' '}
        <span className="font-semibold">
          {Math.min(page * limit, total)}
        </span>{' '}
        of <span className="font-semibold">{total.toLocaleString('en-US')}</span> records
      </span>

      {/* Right: Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Previous */}
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => onPage(page - 1)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-500 font-medium
                     hover:border-gray-300 hover:bg-gray-50 transition
                     disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:bg-white"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
          Previous
        </button>

        {/* Page Numbers */}
        <div className="flex items-center gap-1.5">
          {getPageNumbers().map((p, idx) =>
            p === '…' ? (
              <span key={`ellipsis-${idx}`} className="px-1 text-gray-400 font-medium">…</span>
            ) : (
              <button
                key={p}
                type="button"
                disabled={loading}
                onClick={() => {
                  if (p !== page) onPage(p);
                }}
                className={`w-9 h-9 flex items-center justify-center rounded-lg font-medium transition ${
                  p === page
                    ? 'bg-[#4b6358] text-white shadow-sm'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {p}
              </button>
            )
          )}
        </div>

        {/* Next */}
        <button
          type="button"
          disabled={loading || page >= safeTotalPages}
          onClick={() => onPage(page + 1)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-500 font-medium
                     hover:border-gray-300 hover:bg-gray-50 transition
                     disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:bg-white"
        >
          Next
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Rows Per Page Select */}
        {onLimitChange && (
          <div className="flex items-center gap-2 ml-2">
            <label htmlFor={`rows-${label}`} className="font-medium text-gray-900">
              Rows:
            </label>
            <select
              id={`rows-${label}`}
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="px-3 py-2 pr-8 border border-gray-300 rounded-lg bg-white text-gray-900 font-medium
                         focus:outline-none focus:border-[#4b6358] cursor-pointer"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </nav>
  );
};

const StatusCell: React.FC<{ status: string }> = ({ status }) => (
  <span className="inline-flex items-center gap-2 text-black/80">
    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: statusColor(status) }} />
    {status}
  </span>
);

const BookingCards: React.FC<{ rows: Booking[]; facts: (b: Booking) => [string, string][] }> = ({ rows, facts }) => (
  <ul className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))' }}>
    {rows.map((b) => (
      <li key={b.id} className="rounded-lg border border-gray-200 bg-white p-3 text-[13px] shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 break-words">
            <p className="text-[14px] font-semibold text-black">{b.customer || '—'}</p>
            <p className="text-black/70">PNR {b.pnr || '—'}</p>
          </div>
          <p className="shrink-0 text-[15px] font-semibold text-black tabular-nums">{fmtMoney(b.amount)}</p>
        </div>
        <p className="mt-2 text-black/80 break-words">{b.from || '—'} → {b.destination || '—'}</p>
        <dl className="mt-2 grid grid-cols-2 gap-2">
          {facts(b).map(([name, value]) => (
            <div key={name}>
              <dt className="text-[12px] text-black/60">{name}</dt>
              <dd className="text-black">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-2 pt-2 border-t border-gray-100"><StatusCell status={b.status} /></div>
      </li>
    ))}
  </ul>
);

const TH = 'px-3 py-2.5 font-semibold';
const TD = 'px-3 py-3 text-black/80';

interface BookingMetricSummary { count: number; totalAmount: number; mco: number }

const AmountCard: React.FC<{
  title: string;
  summary: BookingMetricSummary | null;
  loading: boolean;
  children: React.ReactNode;
  error?: string;
}> = ({ title, summary, loading, children, error }) => (
  <div className={`${CARD} border-t-[3px] border-t-[rgb(97,118,101)] p-4 sm:p-5`}>
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      
      {/* Left: Title + Period Controls */}
      <div className="space-y-2.5 min-w-0">
        <div>
          <h2 className="text-[15px] font-semibold text-black">{title}</h2>
          <p className="text-[12px] text-black/60 mt-0.5">
            {loading ? 'Loading summary…' : `${countText(summary?.count || 0, 'booking')} created in selected period`}
          </p>
        </div>
        {children}
        {error && <p className="text-[13px] text-red-700">{error}</p>}
      </div>

      {/* Right: Summary Numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4 shrink-0">
        {/* Total Amount */}
        <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 min-w-[160px]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-black/50">
            Total Amount
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-black tabular-nums">
            {loading || !summary ? '—' : fmtMoney(summary.totalAmount)}
          </p>
        </div>

        {/* Bookings Count */}
        <div className="rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 min-w-[140px]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-black/50">
            Bookings
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-black tabular-nums">
            {loading || !summary ? '—' : summary.count.toLocaleString('en-US')}
          </p>
        </div>

        {/* MCO Amount */}
        <div className="rounded-lg bg-[rgb(97,118,101)]/5 border border-[rgb(97,118,101)]/20 px-4 py-3 min-w-[160px]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[rgb(75,94,79)]">
            MCO Amount
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-[rgb(75,94,79)] tabular-nums">
            {loading || !summary ? '—' : fmtMoney(summary.mco)}
          </p>
        </div>
      </div>

    </div>
  </div>
);

const MonthlyChart: React.FC<{ buckets: Array<{ month: string; count: number }>; day: string; onPick: (month: number) => void; loading: boolean }> = ({ buckets, day, onPick, loading }) => {
  const year = Number(day.slice(0, 4));
  const current = Number(day.slice(5, 7)) - 1;
  const counts = useMemo(() => {
    const arr = Array.from({ length: 12 }, () => 0);
    buckets.forEach(({ month, count }) => {
      if (month.startsWith(`${year}-`)) arr[Number(month.slice(5, 7)) - 1] = count;
    });
    return arr;
  }, [buckets, year]);
  const max = Math.max(1, ...counts);

  return (
    <div className={`${CARD} p-5 flex flex-col h-full`}>
      <h2 className="text-[15px] font-semibold text-black">Bookings created per month, {year}</h2>
      {loading && <p className="mt-2 text-[13px] text-black/60">Loading yearly booking counts…</p>}
      <div className="flex-1 grid grid-cols-12 gap-0.5 sm:gap-2 mt-4 min-h-[250px]">
        {counts.map((n, i) => (
          <button
            key={MONTHS[i]}
            type="button"
            onClick={() => onPick(i)}
            disabled={loading}
            aria-label={`${MONTHS[i]} ${year}, ${countText(n, 'booking')} created`}
            className="flex flex-col justify-end min-w-0 rounded-md hover:bg-gray-50 cursor-pointer"
          >
            <span className="text-[13px] font-semibold text-black text-center">{n || ''}</span>
            <span className="mb-1" />
            <span
              className={`block w-full rounded-t ${i === current ? 'bg-[rgb(97,118,101)]' : 'bg-[rgb(183,197,186)]'}`}
              style={{ height: n ? Math.max(4, Math.round((n / max) * 180)) : 0 }}
            />
            <span className={`border-t border-gray-300 pt-2 text-center text-[10px] sm:text-[12px] ${i === current ? 'font-semibold text-black' : 'text-black/70'}`}>
              {MONTHS[i]}
            </span>
          </button>
        ))}
      </div>
      {/* <p className="mt-3 text-[13px] text-black/70">
        <b className="text-black">{MONTHS[current]} {year}:</b> {countText(counts[current], 'booking')} created
      </p> */}
    </div>
  );
};

const CreatedCalendar: React.FC<{
  created: Array<{ date: string; count: number }>;
  departures: Array<{ date: string; count: number }>;
  day: string;
  onPick: (key: string) => void;
  scope: Scope;
  onScopeChange: (scope: Scope) => void;
  onPeriodDateChange: (date: string) => void;
  loading: boolean;
}> = ({ created, departures, day, onPick, scope, onScopeChange, onPeriodDateChange, loading }) => {
  const y = Number(day.slice(0, 4));
  const m = Number(day.slice(5, 7)) - 1;
  const today = todayKey();
  const byDay = useMemo(() => new Map(created.map((bucket) => [bucket.date, bucket.count])), [created]);
  const departs = useMemo(() => new Map(departures.map((bucket) => [bucket.date, bucket.count])), [departures]);

  return (
    <div className={`${CARD} p-5 h-full`}>
      <h2 className="text-[15px] font-semibold text-black">Bookings created and departures, {MONTHS[m]} {y}</h2>
      <div className="my-3 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-md border border-gray-300 p-1" role="group" aria-label="Created and departure period">
          {(['day', 'month', 'year'] as const).map((period) => (
            <button key={period} type="button" aria-pressed={scope === period} onClick={() => onScopeChange(period)}
              className={`rounded px-3 py-1.5 text-[13px] capitalize ${scope === period ? 'bg-[rgb(97,118,101)] text-white' : 'text-black/70 hover:bg-gray-100'}`}>
              {period}
            </button>
          ))}
        </div>
        {scope === 'month' && (
          <input aria-label="Choose created and departure month" type="month" value={day.slice(0, 7)}
            onChange={(event) => event.target.value && onPeriodDateChange(`${event.target.value}-01`)}
            className="h-9 rounded-md border border-gray-300 bg-white px-3 text-[13px]" />
        )}
        {scope === 'year' && (
          <div className="inline-flex items-center gap-2">
            <button type="button" aria-label="Previous created and departure year" onClick={() => onPeriodDateChange(`${y - 1}-01-01`)} className={`${ARROW} w-9`}>‹</button>
            <input aria-label="Choose created and departure year" type="number" min="2000" max="2100" value={y}
              onChange={(event) => { const next = Number(event.target.value); if (next >= 2000 && next <= 2100) onPeriodDateChange(`${next}-01-01`); }}
              className="h-9 w-28 rounded-md border border-gray-300 bg-white px-3 text-center text-[13px]" />
            <button type="button" aria-label="Next created and departure year" onClick={() => onPeriodDateChange(`${y + 1}-01-01`)} className={`${ARROW} w-9`}>›</button>
          </div>
        )}
      </div>
      <p className="mb-2 text-[12px] text-black/60 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Booking creation count</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-[#2b5f4d]" />Departure day</span>
        {loading && <span>Loading calendar counts…</span>}
      </p>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="py-1 text-[12px] font-semibold text-black/70">{d}</div>
        ))}
        {monthCells(y, m).map((d, i) => {
          if (!d) return <div key={`e-${i}`} />;
          const key = toKey(d);
          const n = byDay.get(key) || 0;
          const dep = departs.get(key) || 0;
          const look =
            key === day
              ? 'bg-[rgb(97,118,101)] border-[rgb(97,118,101)] text-white'
              : n > 0
              ? 'bg-[rgb(227,234,228)] border-[rgb(183,197,186)] text-black hover:brightness-95'
              : key === today
              ? 'bg-white border-[rgb(97,118,101)] text-black hover:bg-gray-50'
              : 'bg-white border-gray-100 text-black hover:bg-gray-50';
          return (
            <button
              key={key}
              type="button"
              onClick={() => onPick(key)}
              disabled={loading}
              aria-label={`${fmtDate(d)}, ${countText(n, 'booking')} created${dep ? `, ${countText(dep, 'departure')}` : ''}`}
              title={dep ? countText(dep, 'departure') : undefined}
              aria-pressed={key === day}
              className={`relative h-[58px] min-w-0 rounded-md border flex flex-col items-center justify-center leading-tight cursor-pointer ${look}`}
            >
              {dep > 0 && <span aria-hidden="true" className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#2b5f4d] ring-1 ring-white" />}
              <span className="text-[13px]">{d.getDate()}</span>
              {n > 0 && <span className="text-[11px] font-semibold">{n}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

type Scope = 'day' | 'month' | 'year';

const CreatedBookings: React.FC<{
  list: Booking[];
  when: string;
  loading: boolean;
  narrow: boolean;
  page: number;
  total: number;
  totalPages: number;
  limit: number;
  onPage: (page: number) => void;
  onLimitChange: (limit: number) => void;
}> = ({ list, when, loading, narrow, page, total, totalPages, limit, onPage, onLimitChange }) => {
  const rows = list;
  const emptyText = loading ? 'Loading bookings…' : `No bookings were created ${when}.`;

  return (
    <div className={`${CARD} ${narrow ? 'p-4' : 'p-5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-[15px] font-semibold text-black">Bookings Created {when}</h2>
      </div>
      {narrow ? (
        rows.length > 0 ? (
          <BookingCards rows={rows} facts={(b) => [['Created', fmtDate(b.created)], ['Departs', fmtDate(b.departure)], ['MCO amount', fmtMoney(b.mco)]]} />
        ) : (
          <p className="py-6 text-center text-[13px] text-black/60">{emptyText}</p>
        )
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-[13px] border-collapse">
            <thead>
              <tr className="bg-gray-50 text-left text-black/70">
                <th scope="col" className={TH}>PNR</th>
                <th scope="col" className={TH}>Customer</th>
                <th scope="col" className={TH}>Route</th>
                <th scope="col" className={TH}>Created</th>
                <th scope="col" className={TH}>Departure</th>
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={`${TH} text-right`}>Amount</th>
                <th scope="col" className={`${TH} text-right`}>MCO amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-t border-gray-200 hover:bg-gray-50/70">
                  <td className="px-3 py-3 font-medium text-black">{b.pnr || '—'}</td>
                  <td className={TD}>{b.customer || '—'}</td>
                  <td className={TD}>{b.from || '—'} → {b.destination || '—'}</td>
                  <td className={`${TD} whitespace-nowrap`}>{fmtDate(b.created)}</td>
                  <td className={`${TD} whitespace-nowrap`} title={`departure_date: ${b.departureRaw}`}>{fmtDate(b.departure)}</td>
                  <td className={TD}><StatusCell status={b.status} /></td>
                  <td className={`${TD} text-right tabular-nums`}>{fmtMoney(b.amount)}</td>
                  <td className={`${TD} text-right tabular-nums text-[rgb(75,94,79)]`}>{fmtMoney(b.mco)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-black/60">
                    {emptyText}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <ServerPagination
        page={page}
        total={total}
        totalPages={totalPages}
        limit={limit}
        onPage={onPage}
        onLimitChange={onLimitChange}
        label="Created bookings pages"
        loading={loading}
      />
    </div>
  );
};

const Departures: React.FC<{
  bookings: Booking[];
  when: string;
  loading: boolean;
  narrow: boolean;
  page: number;
  total: number;
  totalPages: number;
  limit: number;
  onPage: (page: number) => void;
  onLimitChange: (limit: number) => void;
}> = ({ bookings: rows, when, loading, narrow, page, total, totalPages, limit, onPage, onLimitChange }) => {
  return (
    <section className="rounded-lg border border-[#B7C5BA] bg-[#EDF2EE] p-4 sm:p-5 shadow-sm">
      <h2 className="text-xl font-semibold text-[#3F5143]">Departures {when}</h2>
      <p className="mt-4 mb-3 text-[15px] font-semibold text-black">
        {loading ? 'Loading departures…' : total ? `${countText(total, 'departure')} ${when}` : `No departures ${when}`}
      </p>

      {rows.length > 0 ? (
        <>
          {narrow ? (
            <BookingCards rows={rows} facts={(b) => [['Booked on', fmtDate(b.created)], ['Booked how early', bookedEarly(b)]]} />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#B7C5BA] bg-white">
              <table className="w-full min-w-[780px] text-[13px] border-collapse">
                <thead>
                  <tr className="text-left text-black/70">
                    <th scope="col" className={TH}>PNR</th>
                    <th scope="col" className={TH}>Customer</th>
                    <th scope="col" className={TH}>Route</th>
                    <th scope="col" className={TH}>Booked on</th>
                    <th scope="col" className={TH}>Booked how early</th>
                    <th scope="col" className={TH}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b) => (
                    <tr key={b.id} className="border-t border-gray-200 hover:bg-gray-50/70">
                      <td className="px-3 py-3 font-medium text-black">{b.pnr || '—'}</td>
                      <td className={TD}>{b.customer || '—'}</td>
                      <td className={TD}>{b.from || '—'} → {b.destination || '—'}</td>
                      <td className={`${TD} whitespace-nowrap`}>{fmtDate(b.created)}</td>
                      <td className={`${TD} whitespace-nowrap`}>{bookedEarly(b)}</td>
                      <td className={TD}><StatusCell status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : !loading && <p className="py-6 text-center text-[13px] text-black/60">No departures {when}.</p>}

      <ServerPagination
        page={page}
        total={total}
        totalPages={totalPages}
        limit={limit}
        onPage={onPage}
        onLimitChange={onLimitChange}
        label="Departure pages"
        loading={loading}
      />
    </section>
  );
};

const Dashboard: React.FC = () => {
  const [summaryDate, setSummaryDate] = useState(todayKey);
  const [summaryScope, setSummaryScope] = useState<Scope>('month');
  const [listDate, setListDate] = useState(todayKey);
  const [listScope, setListScope] = useState<Scope>('day');
  const [createdPage, setCreatedPage] = useState(1);
  const [departurePage, setDeparturePage] = useState(1);
  const [limit, setLimit] = useState(25);

  const { data, loading, error } = useDashboardData(listDate, listScope, createdPage, departurePage, limit);
  const [summary, setSummary] = useState<BookingMetricSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');

  useEffect(() => {
    let active = true;
    setSummaryLoading(true);
    const token = getAuthToken();
    fetch(`${API_BASE}/bookings/metrics?period=${summaryScope}&date=${encodeURIComponent(summaryDate)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok || !json?.success) throw new Error(json?.message || 'Could not load booking summary');
        if (active) {
          setSummary({ count: Number(json.count) || 0, totalAmount: Number(json.totalAmount) || 0, mco: Number(json.mco) || 0 });
          setSummaryError('');
        }
      })
      .catch((requestError) => {
        if (active) setSummaryError(requestError instanceof Error ? requestError.message : 'Could not load booking summary');
      })
      .finally(() => { if (active) setSummaryLoading(false); });
    return () => { active = false; };
  }, [summaryScope, summaryDate]);

  const changeSummaryDate = (value: string) => setSummaryDate(value);
  const changeListDate = (value: string) => {
    setListDate(value);
    setCreatedPage(1);
    setDeparturePage(1);
  };
  const changeListScope = (value: Scope) => {
    setListScope(value);
    setCreatedPage(1);
    setDeparturePage(1);
  };
  const changeLimit = (nextLimit: number) => {
    setLimit(nextLimit);
    setCreatedPage(1);
    setDeparturePage(1);
  };

  const summaryYear = summaryDate.slice(0, 4);
  const listYear = listDate.slice(0, 4);
  const openDay = (key: string) => {
    changeListDate(key);
    changeListScope('day');
  };
  const openMonth = (m: number) => {
    changeListDate(`${listYear}-${String(m + 1).padStart(2, '0')}-01`);
    changeListScope('month');
  };
  const when = listScope === 'day' ? `on ${fmtDate(fromKey(listDate))}` : listScope === 'month'
    ? `in ${MONTHS[Number(listDate.slice(5, 7)) - 1]} ${listYear}` : `in ${listYear}`;

  const { ref, width } = useWidth();
  const narrow = width < 860;
  const sideBySide = width >= 800;

  return (
    <div ref={ref} className="w-full min-w-0 p-2 sm:p-4 space-y-4">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          Could not load bookings: {error}
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-black">Bookings Created</h1>
        </div>
      </div>
      <div className="grid gap-4">
  <AmountCard
    title="Booking summary"
    summary={summary}
    loading={summaryLoading}
    error={summaryError}
  >
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-md border border-gray-300 p-1 bg-white" role="group" aria-label="Summary period">
        {(['day', 'month', 'year'] as const).map((period) => (
          <button
            key={period}
            type="button"
            aria-pressed={summaryScope === period}
            onClick={() => setSummaryScope(period)}
            className={`rounded px-3 py-1.5 text-[13px] capitalize font-medium transition ${
              summaryScope === period
                ? 'bg-[rgb(97,118,101)] text-white shadow-sm'
                : 'text-black/70 hover:bg-gray-100'
            }`}
          >
            {period}
          </button>
        ))}
      </div>

      {summaryScope === 'day' ? (
        <DayPicker value={summaryDate} onChange={changeSummaryDate} />
      ) : summaryScope === 'month' ? (
        <input
          aria-label="Choose summary month"
          type="month"
          value={summaryDate.slice(0, 7)}
          onChange={(event) => event.target.value && changeSummaryDate(`${event.target.value}-01`)}
          className="h-9 rounded-md border border-gray-300 bg-white px-3 text-[13px] focus:outline-none focus:border-[rgb(97,118,101)]"
        />
      ) : (
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous summary year"
            onClick={() => changeSummaryDate(`${Number(summaryYear) - 1}-01-01`)}
            className={`${ARROW} w-9`}
          >
            ‹
          </button>
          <input
            aria-label="Choose summary year"
            type="number"
            min="2000"
            max="2100"
            value={summaryYear}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (next >= 2000 && next <= 2100) changeSummaryDate(`${next}-01-01`);
            }}
            className="h-9 w-28 rounded-md border border-gray-300 bg-white px-3 text-center text-[13px] focus:outline-none focus:border-[rgb(97,118,101)]"
          />
          <button
            type="button"
            aria-label="Next summary year"
            onClick={() => changeSummaryDate(`${Number(summaryYear) + 1}-01-01`)}
            className={`${ARROW} w-9`}
          >
            ›
          </button>
        </div>
      )}
    </div>
  </AmountCard>
</div>
      <div className="grid gap-4" style={{ gridTemplateColumns: sideBySide ? 'minmax(0, 1.9fr) minmax(0, 1fr)' : 'minmax(0, 1fr)' }}>
        <div className="min-w-0">
          <MonthlyChart buckets={data?.createdByMonth || []} day={listDate} onPick={openMonth} loading={loading} />
        </div>
        <div className="min-w-0">
          <CreatedCalendar created={data?.calendar.created || []} departures={data?.calendar.departures || []} day={listDate} onPick={openDay}
            scope={listScope} onScopeChange={changeListScope} onPeriodDateChange={changeListDate} loading={loading} />
        </div>
      </div>
      <CreatedBookings
        list={data?.created.data || []}
        when={when}
        loading={loading}
        narrow={narrow}
        page={data?.created.page || createdPage}
        total={data?.created.total || 0}
        totalPages={data?.created.totalPages || 1}
        limit={limit}
        onPage={setCreatedPage}
        onLimitChange={changeLimit}
      />
      <Departures
        bookings={data?.departures.data || []}
        when={when}
        loading={loading}
        narrow={narrow}
        page={data?.departures.page || departurePage}
        total={data?.departures.total || 0}
        totalPages={data?.departures.totalPages || 1}
        limit={limit}
        onPage={setDeparturePage}
        onLimitChange={changeLimit}
      />
    </div>
  );
};

export default Dashboard;