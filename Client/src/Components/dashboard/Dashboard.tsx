import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatPacificDate, getPacificDateKey, toPacificCalendarDate } from '../../utils/pacificTime';

const API_BASE: string = import.meta.env.VITE_API_URL || 'https://orca-app-woafk.ondigitalocean.app/api';
const getAuthToken = (): string => localStorage.getItem('auth_token') || '';

const PAGE_SIZE = 200;     
const MAX_PAGES = 50;      
const REFRESH_MS = 60_000; 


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
  [key: string]: unknown; // total amount field is read by name below
}

interface Booking {
  id: string;
  pnr: string;
  customer: string;
  from: string;
  destination: string;
  departure: Date | null;
  status: string;
  created: Date | null;
  department: string;
  amount: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// departure_date is text, e.g. "12/25/2026" or "2026-12-25"
const parseDeparture = (value?: string): Date | null => {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(raw);
  if (us) return new Date(Number(us[3]), Number(us[1]) - 1, Number(us[2]));
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
};

const parseDate = (value?: string): Date | null => {
  if (!value) return null;
  return toPacificCalendarDate(value);
};

const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const sameDay = (a: Date, b: Date) => toKey(a) === toKey(b);

const fmtDate = (d: Date | null) =>
  d ? formatPacificDate(toKey(d), { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

const statusColor = (status: string) => {
  const s = status.toLowerCase();
  if (/(cancel|declin|fail|refund|void)/.test(s)) return '#DC2626'; // red
  if (/(confirm|ticket|issued|complete|success|charged)/.test(s)) return '#059669'; // green
  if (/(new)/.test(s)) return '#0284C7'; // blue
  return '#F59E0B'; // orange
};

// The Bookings table's TOTAL column. If your field has another name, add it to this list.
const AMOUNT_FIELDS = ['total_amount', 'total', 'amount', 'total_price', 'grand_total', 'totalAmount', 'price'];
const pickAmount = (b: RawBooking): number => {
  for (const key of AMOUNT_FIELDS) {
    const n = parseFloat(String(b[key] ?? '').replace(/,/g, ''));
    if (Number.isFinite(n)) return n;
  }
  return 0;
};
const fmtMoney = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Keep ONLY the fields the dashboard needs (card/contact data is dropped right away)
const toBooking = (b: RawBooking): Booking => ({
  id: String(b._id),
  pnr: b.pnr || '',
  customer: b.customer_name || '',
  from: b.from || '',
  destination: b.destination || '',
  departure: parseDeparture(b.departure_date),
  status: (b.booking_status || 'Unknown').trim(),
  created: parseDate(b.add_date) || parseDate(b.createdAt), // same "Add Date" the Bookings table shows
  department: (b.assign_department || '').trim() || 'Unassigned',
  amount: pickAmount(b),
});

/* ======================================================================
   DATA: load all visible bookings from GET /api/bookings
   ====================================================================== */

const useDashboardBookings = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    try {
      const token = getAuthToken();
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const all: Booking[] = [];
      let total = Infinity;
      let page = 1;

      while (all.length < total && page <= MAX_PAGES) {
        const res = await fetch(`${API_BASE}/bookings?page=${page}&limit=${PAGE_SIZE}`, { headers });
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        const json = await res.json();
        if (!json?.success) throw new Error(json?.message || 'Failed to load bookings');
        const rows: RawBooking[] = Array.isArray(json.data) ? json.data : [];
        total = Number(json.total) || 0;
        all.push(...rows.map(toBooking));
        if (rows.length < PAGE_SIZE) break;
        page += 1;
      }

      setBookings(all);
      setTruncated(all.length < total);
      setUpdatedAt(new Date());
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      busy.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  return { bookings, loading, error, updatedAt, truncated, refreshing, reload: load };
};

const DEP_COLOR = 'rgb(97,118,101)'; 
const ADD_COLOR = '#2563EB'; 

/* Small dropdown calendar (replaces the browser's own date popup so it never gets cut off) */
const DayPicker: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => {
  const parse = (v: string) => {
    const [y, m, d] = v.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const selected = value ? parse(value) : toPacificCalendarDate(new Date())!;
  const today = toPacificCalendarDate(new Date())!;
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
  const cells: (Date | null)[] = [
    ...Array.from({ length: new Date(y, m, 1).getDay() }, () => null),
    ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1)),
  ];
  const years = Array.from({ length: 12 }, (_, i) => today.getFullYear() - 6 + i);
  if (!years.includes(y)) years.push(y);
  years.sort((a, b) => a - b);
  const selClass = 'h-7 text-[12px] text-black/70 border border-gray-300 rounded-md px-1 bg-white outline-none';

  const pick = (d: Date) => {
    onChange(toKey(d));
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative mt-2 inline-block">
      <button
        type="button"
        onClick={() => {
          setView(new Date(selected.getFullYear(), selected.getMonth(), 1));
          setOpen((o) => !o);
        }}
        className="inline-flex items-center gap-2 h-8 px-2.5 text-[12px] text-black/70 border border-gray-300 rounded-md bg-white hover:bg-gray-50"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        {fmtDate(selected)}
        <svg className="w-4 h-4 text-black/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </button>

      {open && (
        <div role="dialog" aria-label="Choose date" className="absolute left-0 top-full mt-1 z-50 w-[272px] rounded-lg border border-gray-200 bg-white shadow-lg p-3">
          <div className="flex items-center justify-between gap-1 mb-2">
            <button type="button" aria-label="Previous month" onClick={() => setView(new Date(y, m - 1, 1))}
              className="w-7 h-7 grid place-items-center rounded-md border border-gray-200 text-black/60 hover:bg-gray-50">‹</button>
            <div className="flex items-center gap-1">
              <select value={m} onChange={(e) => setView(new Date(y, Number(e.target.value), 1))} className={selClass} aria-label="Month">
                {MONTHS.map((mm, i) => <option key={mm} value={i}>{mm}</option>)}
              </select>
              <select value={y} onChange={(e) => setView(new Date(Number(e.target.value), m, 1))} className={selClass} aria-label="Year">
                {years.map((yy) => <option key={yy} value={yy}>{yy}</option>)}
              </select>
            </div>
            <button type="button" aria-label="Next month" onClick={() => setView(new Date(y, m + 1, 1))}
              className="w-7 h-7 grid place-items-center rounded-md border border-gray-200 text-black/60 hover:bg-gray-50">›</button>
          </div>

          <div className="grid grid-cols-7 gap-y-0.5 text-center text-[12px]">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1 font-semibold text-black/60">{d}</div>
            ))}
            {cells.map((d, i) =>
              !d ? (
                <div key={`e-${i}`} />
              ) : (
                <button
                  key={toKey(d)}
                  type="button"
                  onClick={() => pick(d)}
                  className={`h-8 rounded-md ${
                    sameDay(d, selected)
                      ? 'bg-[rgb(97,118,101)] text-white font-semibold'
                      : sameDay(d, today)
                      ? 'bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] font-semibold'
                      : 'text-black hover:bg-gray-100'
                  }`}
                >
                  {d.getDate()}
                </button>
              )
            )}
          </div>

          <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-200 text-[12px]">
            <button type="button" onClick={() => pick(toPacificCalendarDate(new Date())!)} className="text-[rgb(97,118,101)] font-medium hover:underline">Today</button>
            <button type="button" onClick={() => setOpen(false)} className="text-black/50 hover:underline">Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

const MonthlyChart: React.FC<{ bookings: Booking[]; focusMonth: Date }> = ({ bookings, focusMonth }) => {
  // two lines: Departure (green) and Add Date (blue), so they can be compared month by month
  const byYear = useMemo(() => {
    const map: Record<string, { dep: number[]; add: number[]; amt: number[] }> = {};
    const get = (y: string) => (map[y] = map[y] || { dep: Array.from({ length: 12 }, () => 0), add: Array.from({ length: 12 }, () => 0), amt: Array.from({ length: 12 }, () => 0) });
    bookings.forEach((b) => {
      if (b.departure) get(String(b.departure.getFullYear())).dep[b.departure.getMonth()] += 1;
      if (b.created) {
        const g = get(String(b.created.getFullYear()));
        g.add[b.created.getMonth()] += 1;
        g.amt[b.created.getMonth()] += b.amount;
      }
    });
    get(getPacificDateKey(new Date()).slice(0, 4));
    return map;
  }, [bookings]);

  const years = Object.keys(byYear).sort().reverse();
  const [year, setYear] = useState(getPacificDateKey(new Date()).slice(0, 4));
  const [hover, setHover] = useState<number | null>(null);

  // When the Departure Schedule month changes, show that month's departures here
  const firstRun = useRef(true);
  const focusKey = `${focusMonth.getFullYear()}-${focusMonth.getMonth()}`;
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setYear(String(focusMonth.getFullYear()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  const zero = Array.from({ length: 12 }, () => 0);
  const depValues = (byYear[year] || { dep: zero }).dep;
  const addValues = (byYear[year] || { add: zero }).add;
  const amtValues = (byYear[year] || { amt: zero }).amt;
  // highlighted month: the one under the mouse, otherwise the calendar's month
  const active = hover !== null ? hover : String(focusMonth.getFullYear()) === year ? focusMonth.getMonth() : null;

  const W = 660, H = 240, padL = 44, padR = 16, padT = 16, padB = 32;
  const max = Math.max(4, Math.ceil(Math.max(...depValues, ...addValues) / 4) * 4);
  const stepX = (W - padL - padR) / 11;
  const yOf = (v: number) => padT + (1 - v / max) * (H - padT - padB);
  const makePts = (vals: number[]) => vals.map((v, i) => ({ x: padL + i * stepX, y: yOf(v), v }));
  const makeLine = (pts: { x: number; y: number }[]) => {
    let l = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      l += ` C${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`;
    }
    return l;
  };
  const depPts = makePts(depValues);
  const addPts = makePts(addValues);
  const depLine = makeLine(depPts);
  const addLine = makeLine(addPts);
  const baseY = H - padB;
  const depArea = `${depLine} L${depPts[11].x} ${baseY} L${depPts[0].x} ${baseY} Z`;
  const grid = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const depTotal = depValues.reduce((s, v) => s + v, 0);
  const addTotal = addValues.reduce((s, v) => s + v, 0);
  const yearAmount = amtValues.reduce((s, v) => s + v, 0);
  const monthIdx = active !== null ? active : Number(getPacificDateKey(new Date()).slice(5, 7)) - 1;

  // day card: pick any date with the browser calendar (default today)
  const [dayStr, setDayStr] = useState(() => getPacificDateKey(new Date()));
  const dayStats = useMemo(() => {
    const picked = dayStr || getPacificDateKey(new Date());
    let amount = 0, count = 0;
    bookings.forEach((b) => {
      if (b.created && toKey(b.created) === picked) {
        amount += b.amount;
        count += 1;
      }
    });
    return { amount, count };
  }, [bookings, dayStr]);

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(11, Math.round((x - padL) / stepX))));
  };

  const hp = active !== null ? depPts[active] : null;
  const ap = active !== null ? addPts[active] : null;
  const tipW = 130;
  const tipX = hp ? Math.min(Math.max(hp.x - tipW / 2, padL), W - padR - tipW) : 0;
  const tipY = hp && ap ? Math.max(Math.min(hp.y, ap.y) - 90, 2) : 0;

  return (
    <div className="space-y-4">
      {/* ---------- Total amount (by Creating Date) ---------- */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
         <div className="rounded-lg bg-white border border-gray-200 overflow-hidden ">
          <div className="h-0.5 w-full rounded-t-lg bg-[rgb(97,118,101)]" />
          <div className="p-5">
            <p className="text-[13px] font-medium text-black/70">Total Amount: Day</p>
            <DayPicker value={dayStr} onChange={setDayStr} />
            <p className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-black">{fmtMoney(dayStats.amount)}</p>
            <p className="text-[11px] text-black/50 mt-1">
              {dayStats.count} {dayStats.count === 1 ? 'booking' : 'bookings'} 
            </p>
          </div>
        </div>
        {[
          { label: `Total Amount : ${MONTHS[monthIdx]} ${year}`, value: amtValues[monthIdx] },
          { label: `Total Amount : Year ${year}`, value: yearAmount },
        ].map((c) => (
          <div key={c.label} className="rounded-lg bg-white border border-gray-200 overflow-hidden">
            <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
            <div className="p-5">
              <p className="text-[13px] font-medium text-black/70">{c.label}</p>
              <p className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-black">{fmtMoney(c.value)}</p>
              <p className="text-[11px] text-black/50 mt-1"></p>
            </div>
          </div>
        ))}
      </div>
    <div className="rounded-lg bg-white border border-gray-200 p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <h2 className="text-[15px] font-semibold text-black">Bookings per Month</h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-black/70 mt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: DEP_COLOR }} />
              Departure Date: <b className="text-black">{depTotal}</b>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: ADD_COLOR }} />
              Creating Date: <b className="text-black">{addTotal}</b>
            </span>
            <span className="text-black/50"></span>
          </div>
        </div>
        <div className="flex items-center gap-2">
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          aria-label="Select year"
          className="text-[13px] text-black/70 border border-gray-200 rounded-md px-2 py-1.5 bg-white outline-none focus:border-[rgb(97,118,101)]"
        >
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block select-none"
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label={`Bookings per month in ${year}`}
      >
        {grid.map((g) => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={yOf(g)} y2={yOf(g)} stroke="#E5E7EB" strokeDasharray="4 4" />
            <text x={padL - 8} y={yOf(g) + 4} textAnchor="end" fontSize="11" fill="#6B7280">{Math.round(g)}</text>
          </g>
        ))}
        {hp && <rect x={hp.x - 13} y={padT} width={26} height={baseY - padT} rx={4} fill="rgba(97,118,101,0.10)" />}
        <path d={depArea} fill="rgba(97,118,101,0.10)" />
        <path d={addLine} fill="none" stroke={ADD_COLOR} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="6 4" />
        <path d={depLine} fill="none" stroke={DEP_COLOR} strokeWidth={2.5} strokeLinecap="round" />
        {MONTHS.map((m, i) => (
          <text key={m} x={padL + i * stepX} y={H - 10} textAnchor="middle" fontSize="11" fill="#6B7280">{m}</text>
        ))}
        {hp && ap && active !== null && (
          <g>
            <circle cx={ap.x} cy={ap.y} r={5} fill="#fff" stroke={ADD_COLOR} strokeWidth={3} />
            <circle cx={hp.x} cy={hp.y} r={5} fill="#fff" stroke={DEP_COLOR} strokeWidth={3} />
            <rect x={tipX} y={tipY} width={tipW} height={78} rx={6} fill="#fff" stroke="#E5E7EB" />
            <text x={tipX + 10} y={tipY + 18} fontSize="11" fontWeight={600} fill="#111827">{MONTHS[active]} {year}</text>
            <circle cx={tipX + 14} cy={tipY + 31} r={4} fill={DEP_COLOR} />
            <text x={tipX + 24} y={tipY + 35} fontSize="11" fill="#374151">Departure: {hp.v}</text>
            <circle cx={tipX + 14} cy={tipY + 48} r={4} fill={ADD_COLOR} />
            <text x={tipX + 24} y={tipY + 52} fontSize="11" fill="#374151">Creating Date: {ap.v}</text>
            <text x={tipX + 10} y={tipY + 70} fontSize="11" fontWeight={600} fill="#374151">Amount: {fmtMoney(amtValues[active])}</text>
          </g>
        )}
      </svg>
    </div>
    </div>
  );
};
const DepartmentCard: React.FC<{ bookings: Booking[] }> = ({ bookings }) => {
  const rows = useMemo(() => {
    const map = new Map<string, number>();
    bookings.forEach((b) => map.set(b.department, (map.get(b.department) || 0) + 1));
    return Array.from(map, ([department, count]) => ({ department, count })).sort((a, b) => b.count - a.count);
  }, [bookings]);
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="rounded-lg bg-white border border-gray-200 p-5">
      <h2 className="text-[15px] font-semibold text-black">Bookings by Department</h2>
     
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.department}>
            <div className="flex items-center justify-between text-[13px] mb-1">
              <span className="text-black/80 font-medium break-words pr-3">{r.department}</span>
              <span className="font-semibold text-black">{r.count}</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full rounded-full bg-[rgb(97,118,101)]" style={{ width: `${(r.count / max) * 100}%` }} />
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="text-[13px] text-black/50">No bookings yet.</p>}
      </div>
    </div>
  );
};

//card filter//

const ROW_OPTIONS = [10, 25, 50, 100];

const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

const RecentBookings: React.FC<{ bookings: Booking[]; date: Date | null; month: Date }> = ({ bookings, date, month }) => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const dayBookings = useMemo(
    () =>
      bookings.filter((b) => b.departure && (date ? sameDay(b.departure, date) : sameMonth(b.departure, month))),
    [bookings, date, month]
  );

  const statuses = useMemo(() => Array.from(new Set(dayBookings.map((b) => b.status))).sort(), [dayBookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const time = (b: Booking) => (b.created ? b.created.getTime() : 0);
    return dayBookings
      .filter((b) => status === 'All' || b.status === status)
      .filter((b) => !q || `${b.pnr} ${b.customer} ${b.from} ${b.destination}`.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'newest' ? time(b) - time(a) : time(a) - time(b)));
  }, [dayBookings, search, status, sort]);

  // go back to page 1 when the date or a filter changes
  useEffect(() => {
    setPage(1);
  }, [date, month, search, status, sort, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * rowsPerPage;
  const end = Math.min(start + rowsPerPage, filtered.length);
  const rows = filtered.slice(start, start + rowsPerPage);
  const dateLabel = date
    ? formatPacificDate(toKey(date), { month: 'long', day: 'numeric', year: 'numeric' })
    : formatPacificDate(`${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-01`, { month: 'long', year: 'numeric' });

  const selectClass =
    'shrink-0 h-[38px] text-[13px] text-black/70 border border-gray-300 rounded-md px-3 bg-white outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600';

  return (
    <div className="rounded-lg bg-white border border-gray-200 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-[15px] font-semibold text-black">Recent Bookings</h2>
          <p className="text-[12px] text-black/60 mt-0.5">Departing {date ? 'on' : 'in'} {dateLabel}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label style={{ width: 200 }} className="shrink-0 flex items-center gap-2 h-[38px] border border-gray-300 rounded-md px-3 bg-white focus-within:border-blue-600 focus-within:ring-1 focus-within:ring-blue-600">
            <svg className="w-4 h-4 text-black/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeWidth={2} d="M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PNR, name..."
              aria-label="Search bookings"
              className="flex-1 min-w-0 h-full !bg-transparent !border-0 !p-0 !shadow-none !outline-none !ring-0 text-[13px] placeholder:text-black/40"
            />
          </label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 200 }} className={selectClass} aria-label="Filter by status">
            <option value="All">Status: All</option>
            {statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')} style={{ width: 160 }} className={selectClass} aria-label="Sort">
            <option value="newest"> Newest</option>
            <option value="oldest"> Oldest</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-[13px] border-collapse">
          <thead>
            <tr className="bg-gray-50 text-left text-black/60">
              <th className="px-3 py-2.5 font-medium">PNR</th>
              <th className="px-3 py-2.5 font-medium">Customer</th>
              <th className="px-3 py-2.5 font-medium">Route</th>
              <th className="px-3 py-2.5 font-medium">Departure</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-t border-gray-200 hover:bg-gray-50/70">
                <td className="px-3 py-3 font-medium text-black">{b.pnr || '—'}</td>
                <td className="px-3 py-3 text-black/70">{b.customer || '—'}</td>
                <td className="px-3 py-3 text-black/70">{b.from} → {b.destination}</td>
                <td className="px-3 py-3 text-black/70">{fmtDate(b.departure)}</td>
                <td className="px-3 py-3">
                  <span className="inline-flex items-center gap-2 text-black/70">
                    <span className="w-2 h-2 rounded-full" style={{ background: statusColor(b.status) }} />
                    {b.status}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-black/50">
                  {dayBookings.length === 0 ? `No bookings ${date ? 'on' : 'in'} ${dateLabel}.` : 'No bookings match your search.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-gray-200 text-[13px] text-black/70">
          <span>
            Showing <b className="text-black">{start + 1}</b> to <b className="text-black">{end}</b> of{' '}
            <b className="text-black">{filtered.length}</b> records
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-md border border-gray-200 bg-white text-black/70 hover:bg-gray-50 disabled:text-black/35 disabled:cursor-not-allowed disabled:hover:bg-white"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPage(n)}
                aria-current={n === currentPage ? 'page' : undefined}
                className={`h-9 min-w-9 px-3 rounded-md border ${
                  n === currentPage
                    ? 'bg-[rgb(97,118,101)] border-[rgb(97,118,101)] text-white font-semibold'
                    : 'border-gray-200 bg-white text-black/70 hover:bg-gray-50'
                }`}
              >
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-md border border-gray-200 bg-white text-black/70 hover:bg-gray-50 disabled:text-black/35 disabled:cursor-not-allowed disabled:hover:bg-white"
            >
              Next
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <label className="flex items-center gap-2 ml-2">
              <span>Rows:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
                style={{ width: 80 }}
                className="h-9 px-2 rounded-md border border-gray-300 bg-white text-black/70 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              >
                {ROW_OPTIONS.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};


const DepartureCalendar: React.FC<{
  bookings: Booking[];
  selected: Date | null;
  setSelected: (d: Date | null) => void;
  viewMonth: Date;
  setViewMonth: (d: Date) => void;
}> = ({ bookings, selected, setSelected, viewMonth, setViewMonth }) => {
  const today = useMemo(() => toPacificCalendarDate(new Date())!, []);

  const byDay = useMemo(() => {
    const map = new Map<string, Booking[]>();
    bookings.forEach((b) => {
      if (!b.departure) return;
      const k = toKey(b.departure);
      map.set(k, [...(map.get(k) || []), b]);
    });
    return map;
  }, [bookings]);

  const addByDay = useMemo(() => {
    const map = new Map<string, number>();
    bookings.forEach((b) => {
      if (!b.created) return;
      const k = toKey(b.created);
      map.set(k, (map.get(k) || 0) + 1);
    });
    return map;
  }, [bookings]);

  // selected day, or the whole month shown when no day is selected
  const list = useMemo(
    () =>
      selected
        ? byDay.get(toKey(selected)) || []
        : bookings.filter((b) => b.departure && sameMonth(b.departure, viewMonth)),
    [selected, byDay, bookings, viewMonth]
  );

  // pie chart: departures grouped by status
  const slices = useMemo(() => {
    const map = new Map<string, number>();
    list.forEach((b) => map.set(b.status, (map.get(b.status) || 0) + 1));
    return Array.from(map, ([label, count]) => ({ label, count, color: statusColor(label) }))
      .sort((a, b) => b.count - a.count);
  }, [list]);

  const R = 70;
  const C = 80;
  let angle = -Math.PI / 2;
  const arcs = slices.map((s) => {
    const sweep = (s.count / list.length) * Math.PI * 2;
    const a0 = angle;
    const a1 = angle + sweep;
    angle = a1;
    const x0 = C + R * Math.cos(a0), y0 = C + R * Math.sin(a0);
    const x1 = C + R * Math.cos(a1), y1 = C + R * Math.sin(a1);
    const large = sweep > Math.PI ? 1 : 0;
    return { ...s, d: `M${C} ${C} L${x0} ${y0} A${R} ${R} 0 ${large} 1 ${x1} ${y1} Z` };
  });
  const y = viewMonth.getFullYear();
  const m = viewMonth.getMonth();
  const cells: (Date | null)[] = [
    ...Array.from({ length: new Date(y, m, 1).getDay() }, () => null),
    ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1)),
  ];

  return (
    <div className="rounded-lg bg-white border border-gray-200 p-5">
      <h2 className="text-[15px] font-semibold text-black text-center mb-4">Departure Schedule</h2>

      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={() => { setViewMonth(new Date(y, m - 1, 1)); setSelected(null); }} aria-label="Previous month"
          className="w-8 h-8 grid place-items-center rounded-md border border-gray-200 text-black/60 hover:bg-gray-50">‹</button>
        <span className="text-[13px] font-medium text-black px-3 py-1.5 rounded-md bg-gray-50 border border-gray-200">
          {formatPacificDate(`${y}-${String(m + 1).padStart(2, '0')}-01`, { month: 'long', year: 'numeric' })}
        </span>
        <button type="button" onClick={() => { setViewMonth(new Date(y, m + 1, 1)); setSelected(null); }} aria-label="Next month"
          className="w-8 h-8 grid place-items-center rounded-md border border-gray-200 text-black/60 hover:bg-gray-50">›</button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center text-[12px]">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="py-1.5 font-semibold text-black/70">{d}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`e-${i}`} />;
          const isSel = selected !== null && sameDay(d, selected);
          const isToday = sameDay(d, today);
          const has = byDay.has(toKey(d));
          const hasAdd = addByDay.has(toKey(d));
          return (
            <button
              key={toKey(d)}
              type="button"
              title={`${(byDay.get(toKey(d)) || []).length} departing · ${addByDay.get(toKey(d)) || 0} added`}
              onClick={() => setSelected(isSel ? null : d)}
              className={`relative h-8 rounded-md transition-colors ${
                isSel
                  ? 'bg-[rgb(97,118,101)] text-white font-semibold'
                  : isToday
                  ? 'bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] font-semibold'
                  : 'text-black hover:bg-gray-100'
              }`}
            >
              {d.getDate()}
              {(has || hasAdd) && (
                <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 flex gap-0.5">
                  {has && <span className="w-1.5 h-1.5 rounded-full" style={{ background: isSel ? '#fff' : DEP_COLOR }} />}
                  {hasAdd && <span className="w-1.5 h-1.5 rounded-full" style={{ background: isSel ? '#BFDBFE' : ADD_COLOR }} />}
                </span>
              )}
            </button>
          );
        })}
      </div>


      <div className="border-t border-gray-200 mt-4 pt-4">
        <div className="flex items-center gap-2">
          <h3 className="text-[14px] font-semibold text-black">Departures</h3>
          <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[rgb(97,118,101)] text-white">{list.length}</span>
        </div>
        <p className="text-[12px] text-black/60 mt-0.5 mb-3">
          {selected
            ? formatPacificDate(toKey(selected), { month: 'long', day: 'numeric', year: 'numeric' })
            : `All of ${formatPacificDate(`${y}-${String(m + 1).padStart(2, '0')}-01`, { month: 'long', year: 'numeric' })}`}
        </p>
        {list.length === 0 ? (
          <p className="text-[13px] text-black/50 py-2">No departures {selected ? 'on this day' : 'in this month'}.</p>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <svg viewBox="0 0 160 160" className="w-36 h-36 shrink-0" role="img" aria-label="Departures by status">
              {slices.length === 1 ? (
                <circle cx={C} cy={C} r={R} fill={slices[0].color} />
              ) : (
                arcs.map((a) => <path key={a.label} d={a.d} fill={a.color} stroke="#fff" strokeWidth={2} />)
              )}
              <circle cx={C} cy={C} r={38} fill="#fff" />
              <text x={C} y={C - 2} textAnchor="middle" fontSize="22" fontWeight={600} fill="#111827">{list.length}</text>
              <text x={C} y={C + 16} textAnchor="middle" fontSize="11" fill="#6B7280">departures</text>
            </svg>
            <ul className="w-full space-y-2">
              {slices.map((s) => (
                <li key={s.label} className="flex items-start justify-between gap-3 text-[13px]">
                  <span className="flex items-start gap-2 min-w-0 text-black/70">
                    <span className="w-2.5 h-2.5 mt-1 rounded-full shrink-0" style={{ background: s.color }} />
                    <span className="break-words">{s.label}</span>
                  </span>
                  <span className="font-semibold text-black">{s.count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};


const icon = (d: string) => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);

const Dashboard: React.FC = () => {
  const { bookings, loading, error, truncated } = useDashboardBookings();
  const [selectedDate, setSelectedDate] = useState<Date | null>(() => toPacificCalendarDate(new Date()));
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const d = toPacificCalendarDate(new Date())!;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const now = toPacificCalendarDate(new Date())!;
  const thisMonth = bookings.filter(
    (b) => b.created && b.created.getFullYear() === now.getFullYear() && b.created.getMonth() === now.getMonth()
  ).length;
  const departuresToday = bookings.filter((b) => b.departure && sameDay(b.departure, now)).length;
  const show = (n: number) => (loading ? '—' : n.toLocaleString('en-US'));

  const stats = [
    { label: 'Total Bookings', value: show(bookings.length), icon: icon('M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z') },
    { label: 'Bookings This Month', value: show(thisMonth), icon: icon('M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z') },
    { label: 'Departures Today', value: show(departuresToday), icon: icon('M12 19l9 2-9-18-9 18 9-2zm0 0v-8') },
    {
      label: 'Departments',
      value: show(new Set(bookings.map((b) => b.department).filter((d) => d !== 'Unassigned')).size),
      icon: icon('M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z'),
    },
  ];

  return (
    <div className="p-2 sm:p-4 space-y-4">
    
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          Could not load bookings: {error}
        </div>
      )}
      {truncated && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
          Showing the latest {(MAX_PAGES * PAGE_SIZE).toLocaleString('en-US')} bookings only.
        </div>
      )}

      {/* ---------- Stats ---------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg bg-white border border-gray-200 overflow-hidden transition-colors hover:border-gray-300">
            <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />
            <div className="p-5">
              <div className="flex items-center gap-2.5">
                <div className="grid place-items-center w-9 h-9 rounded-lg shrink-0 bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)]">
                  {stat.icon}
                </div>
                <p className="text-[13px] font-medium text-black/70">{stat.label}</p>
              </div>
              <p className="mt-4 text-2xl sm:text-3xl font-semibold tracking-tight text-black">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ---------- Main grid ---------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <MonthlyChart bookings={bookings} focusMonth={calendarMonth} />
          <RecentBookings bookings={bookings} date={selectedDate} month={calendarMonth} />
        </div>
        <div className="space-y-4 min-w-0">
          <DepartmentCard bookings={bookings} />
          <DepartureCalendar
            bookings={bookings}
            selected={selectedDate}
            setSelected={setSelectedDate}
            viewMonth={calendarMonth}
            setViewMonth={setCalendarMonth}
          />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
