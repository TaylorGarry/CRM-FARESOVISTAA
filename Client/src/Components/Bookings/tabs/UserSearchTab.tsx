import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type BookingRecord } from '../../../services/bookingApi';
import { saleTypeApi } from '../../../services/masterApi';
import { type SaleType } from '../../../types/master';
import DateInput from '../../../utils/DateInput';
import { TRIP_TYPES } from '../../../constants/bookingConstants';

interface Props {
  booking: BookingRecord;
  readOnly: boolean;
  onSaved: (updated: BookingRecord) => void;
};

const UserSearchTab: React.FC<Props> = ({ booking, readOnly, onSaved }) => {
  const [tripType, setTripType] = useState<'Oneway' | 'Roundtrip'>(
    booking.trip_type || 'Oneway'
  );
  const [from, setFrom] = useState(booking.from || '');
  const [destination, setDestination] = useState(booking.destination || '');
  const [departureDate, setDepartureDate] = useState(booking.departure_date || '');
  const [returnDate, setReturnDate] = useState(booking.return_date || '');
  const [reasonOfSale, setReasonOfSale] = useState(booking.reason_of_sale || '');
  const [saleTypes, setSaleTypes] = useState<SaleType[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchSaleTypes = async () => {
      try {
        const res = await saleTypeApi.getAll();
        if (active && res.data.success) {
          setSaleTypes(
            res.data.data.filter(
              (saleType) =>
                saleType.seal_status === 'Enabled' && saleType.seal_type.trim()
            )
          );
        }
      } catch {
        if (active) toast.error('Failed to load sale types');
      }
    };

    fetchSaleTypes();
    return () => { active = false; };
  }, []);

  const handleSave = async () => {
    if (!from.trim() || !destination.trim()) {
      toast.error('From and Destination are required');
      return;
    }
    setSaving(true);
    try {
      const res = await bookingApi.updateSearchInfo(booking._id, {
        trip_type: tripType,
        from: from.trim(),
        destination: destination.trim(),
        departure_date: departureDate,
        return_date: tripType === 'Roundtrip' ? returnDate : '',
        reason_of_sale: reasonOfSale,
      });
      if (res.data.success) {
        toast.success('Search info updated');
        onSaved(res.data.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update search info');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder:text-slate-400 ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 hover:border-sky-400 transition-colors ' +
    'disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed';
  const labelCls = 'block text-[12px] sm:text-[13px] font-semibold text-slate-700 mb-1.5';

  return (
    <div className="relative overflow-hidden bg-white rounded-xl border border-slate-200 shadow-sm">
      {/* Aviation-themed top accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

      <div className="p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-600 shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
            </svg>
          </span>
          <h2 className="text-xs sm:text-sm font-bold text-slate-700 uppercase tracking-wider">
            User Search
          </h2>
        </div>

        <div className="border-t border-dashed border-slate-300 mb-5" />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          {/* Trip Type — segmented toggle */}
          <div className="md:col-span-2 lg:col-span-3">
            <label className={labelCls}>Trip Type</label>
            <div
              role="radiogroup"
              aria-label="Trip Type"
              className={`inline-flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 ${
                readOnly ? 'opacity-70' : ''
              }`}
            >
              {TRIP_TYPES.map((t) => {
                const checked = tripType === t;
                return (
                  <label
                    key={t}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] sm:text-[13px] font-semibold transition-all ${
                      checked
                        ? 'bg-white text-sky-700 shadow-sm border border-sky-200'
                        : 'text-slate-600 hover:text-slate-800'
                    } ${readOnly ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <input
                      type="radio"
                      name="trip_type"
                      checked={checked}
                      onChange={() => !readOnly && setTripType(t)}
                      disabled={readOnly}
                      className="sr-only"
                    />
                    {t === 'Roundtrip' ? (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M8 7h12m0 0l-4-4m4 4l-4 4M16 17H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    ) : (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M5 12h14m0 0l-6-6m6 6l-6 6" />
                      </svg>
                    )}
                    {t}
                  </label>
                );
              })}
            </div>
          </div>

          {/* From & Destination — route pair */}
          <div className="md:col-span-2 lg:col-span-3">
            <div className="relative grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>From</label>
                <input
                  type="text"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  disabled={readOnly}
                  className={inputCls}
                />
              </div>

              {/* Plane connector (desktop only) */}
              <div className="hidden md:flex items-center justify-center absolute left-1/2 -translate-x-1/2 bottom-2 w-8 h-8 rounded-full bg-white border border-sky-200 text-sky-600 shadow-sm z-10">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M2 12l20-8-8 20-2.5-8.5L2 12z" />
                </svg>
              </div>

              <div>
                <label className={labelCls}>Destination</label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  disabled={readOnly}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Departure */}
          <div>
            <label className={labelCls}>Departure Date</label>
            {readOnly ? (
              <input type="text" value={departureDate} disabled className={inputCls} />
            ) : (
              <DateInput
                className={inputCls}
                value={departureDate}
                onChange={setDepartureDate}
              />
            )}
          </div>

          {/* Return */}
          {tripType === 'Roundtrip' && (
            <div>
              <label className={labelCls}>Return Date</label>
              {readOnly ? (
                <input type="text" value={returnDate} disabled className={inputCls} />
              ) : (
                <DateInput
                  className={inputCls}
                  value={returnDate}
                  onChange={setReturnDate}
                />
              )}
            </div>
          )}

          {/* Reason of Sale */}
          <div>
            <label className={labelCls}>Reason of Sale</label>
            <select
              value={reasonOfSale}
              onChange={(e) => setReasonOfSale(e.target.value)}
              disabled={readOnly}
              className={inputCls}
            >
              <option value="">Select reason</option>
              {reasonOfSale &&
                !saleTypes.some((saleType) => saleType.seal_type === reasonOfSale) && (
                  <option value={reasonOfSale}>{reasonOfSale}</option>
                )}
              {saleTypes.map((saleType) => (
                <option key={saleType._id} value={saleType.seal_type}>
                  {saleType.seal_type}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Save */}
        {!readOnly && (
          <div className="mt-8 flex justify-center sm:justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                         bg-gradient-to-r from-sky-600 to-blue-600 text-white text-sm font-semibold
                         rounded-lg shadow-sm hover:from-sky-700 hover:to-blue-700 hover:shadow-md
                         active:scale-[0.98] transition-all
                         disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
              {saving ? 'Saving...' : 'Update Search Info'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserSearchTab;