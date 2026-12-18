import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  bookingApi,
  type BookingRecord,
  type BookingPax,
} from '../../../services/bookingApi';
import DateInput from '../../../utils/DateInput';

interface Props {
  booking: BookingRecord;
  readOnly: boolean;
  onSaved: (updated: BookingRecord) => void;
}

const emptyPax: BookingPax = {
  type: 'Adult',
  gender: 'Male',
  first_name: '',
  middle_name: '',
  last_name: '',
  dob: '',
  passport_number: '',
  pid: '',
  ped: '',
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <label className="block text-[10px] uppercase tracking-wider font-medium text-gray-500 mb-1">{label}</label>
    {children}
  </div>
);

const PassengerInfoTab: React.FC<Props> = ({ booking, readOnly, onSaved }) => {
  const [pax, setPax] = useState<BookingPax[]>(
    booking.pax?.length ? booking.pax.map((p) => ({ ...emptyPax, ...p })) : [{ ...emptyPax }]
  );
  const [saving, setSaving] = useState(false);

  const addPax = () =>
    setPax((prev) => [...prev, { ...emptyPax }]);

  const removePax = (index: number) =>
    setPax((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev
    );

  const updatePax = <K extends keyof BookingPax>(
    index: number,
    key: K,
    value: BookingPax[K]
  ) =>
    setPax((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [key]: value } : p))
    );

  const handleSave = async () => {
    const valid = pax.filter((p) => p.first_name.trim());
    if (!valid.length) {
      toast.error('At least one passenger with a first name is required');
      return;
    }
    setSaving(true);
    try {
      const res = await bookingApi.updatePaxInfo(booking._id, valid);
      if (res.data.success) {
        toast.success('Passenger info updated');
        onSaved(res.data.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update pax info');
    } finally {
      setSaving(false);
    }
  };

const inputCls =
  'w-full px-2 py-1.5 text-[13px] border border-gray-200 rounded-lg bg-white text-gray-800 placeholder:text-gray-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-[rgb(97,118,101)]/30 focus:border-[rgb(97,118,101)] hover:border-gray-300 transition ' +
  'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed';

  return (
  <div className="bg-white rounded-lg border border-gray-200">
    {/* Top accent bar — solid, muted green */}
    <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />

    <div className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2.5 mb-4">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </span>
        <h2 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Passenger Info
        </h2>
        <span className="ml-auto text-[11px] font-medium text-[rgb(97,118,101)] bg-[rgb(97,118,101)]/10 border border-[rgb(97,118,101)]/20 rounded-full px-2.5 py-0.5">
          {pax.length} {pax.length === 1 ? 'passenger' : 'passengers'}
        </span>
      </div>

      <div className="border-t border-dashed border-gray-200 mb-5" />

      {!readOnly && (
        <button
          type="button"
          onClick={addPax}
          className="mb-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-medium rounded-lg
                     border border-gray-200 text-[rgb(97,118,101)] bg-white
                     hover:bg-gray-50 hover:border-gray-300 active:scale-[0.98] transition"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          ADD PAX
        </button>
      )}

      {/* ---------- Desktop table (lg+) ---------- */}
      <div className="hidden lg:block overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-[13px]">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-gray-500">
              <th className="px-2 py-2.5">Type</th>
              <th className="px-2 py-2.5">Gender</th>
              <th className="px-2 py-2.5">FName</th>
              <th className="px-2 py-2.5">MName</th>
              <th className="px-2 py-2.5">LName</th>
              <th className="px-2 py-2.5">DOB (MM/DD/YYYY)</th>
              <th className="px-2 py-2.5">Passport Number</th>
              <th className="px-2 py-2.5">PID</th>
              <th className="px-2 py-2.5">PED</th>
              {!readOnly && <th className="px-2 py-2.5 text-center">Action</th>}
            </tr>
          </thead>
          <tbody>
            {pax.map((p, idx) => (
              <tr
                key={idx}
                className={`border-b border-gray-100 transition-colors hover:bg-gray-50 ${
                  idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'
                }`}
              >
                <td className="px-1 py-1">
                  <select
                    value={p.type}
                    onChange={(e) => updatePax(idx, 'type', e.target.value as BookingPax['type'])}
                    disabled={readOnly}
                    className={inputCls}
                  >
                    {(['Adult', 'Child', 'Infant'] as const).map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </td>
                <td className="px-1 py-1">
                  <select
                    value={p.gender}
                    onChange={(e) => updatePax(idx, 'gender', e.target.value as BookingPax['gender'])}
                    disabled={readOnly}
                    className={inputCls}
                  >
                    {(['Male', 'Female', 'Other'] as const).map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    value={p.first_name}
                    onChange={(e) => updatePax(idx, 'first_name', e.target.value)}
                    disabled={readOnly}
                    className={inputCls}
                  />
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    value={p.middle_name || ''}
                    onChange={(e) => updatePax(idx, 'middle_name', e.target.value)}
                    disabled={readOnly}
                    className={inputCls}
                  />
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    value={p.last_name}
                    onChange={(e) => updatePax(idx, 'last_name', e.target.value)}
                    disabled={readOnly}
                    className={inputCls}
                  />
                </td>
                <td className="px-1 py-1">
                  {readOnly ? (
                    <input type="text" value={p.dob || ''} disabled className={inputCls} />
                  ) : (
                    <DateInput
                      className={inputCls}
                      value={p.dob || ''}
                      onChange={(v) => updatePax(idx, 'dob', v)}
                    />
                  )}
                </td>
                <td className="px-1 py-1">
                  <input
                    type="text"
                    value={p.passport_number || ''}
                    onChange={(e) => updatePax(idx, 'passport_number', e.target.value)}
                    disabled={readOnly}
                    className={inputCls}
                  />
                </td>
                <td className="px-1 py-1">
                  {readOnly ? (
                    <input type="text" value={p.pid || ''} disabled className={inputCls} />
                  ) : (
                    <DateInput
                      className={inputCls}
                      value={p.pid || ''}
                      onChange={(v) => updatePax(idx, 'pid', v)}
                    />
                  )}
                </td>
                <td className="px-1 py-1">
                  {readOnly ? (
                    <input type="text" value={p.ped || ''} disabled className={inputCls} />
                  ) : (
                    <DateInput
                      className={inputCls}
                      value={p.ped || ''}
                      onChange={(v) => updatePax(idx, 'ped', v)}
                    />
                  )}
                </td>
                {!readOnly && (
                  <td className="px-1 py-1 text-center">
                    <button
                      type="button"
                      onClick={() => removePax(idx)}
                      disabled={pax.length === 1}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] rounded-lg
                                 border border-gray-200 text-gray-600
                                 hover:bg-red-50 hover:text-red-700 hover:border-red-200
                                 active:scale-[0.98] transition
                                 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-600 disabled:hover:border-gray-200"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ---------- Mobile / tablet card view (< lg) ---------- */}
      <div className="lg:hidden space-y-3">
        {pax.map((p, idx) => (
          <div
            key={idx}
            className="rounded-lg border border-gray-200 bg-white overflow-hidden"
          >
            {/* Passenger header */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 border-b border-gray-200">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-gray-700">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[rgb(97,118,101)]/15 text-[rgb(97,118,101)] text-[10px] font-semibold">
                  {idx + 1}
                </span>
                Passenger {idx + 1}
              </span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => removePax(idx)}
                  disabled={pax.length === 1}
                  aria-label="Delete passenger"
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md
                             border border-gray-200 text-gray-500
                             hover:bg-red-50 hover:text-red-600 hover:border-red-200
                             active:scale-95 transition
                             disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>

            {/* Passenger body */}
            <div className="grid grid-cols-2 gap-x-3 gap-y-3 p-3">
              <Field label="Type">
                <select
                  value={p.type}
                  onChange={(e) => updatePax(idx, 'type', e.target.value as BookingPax['type'])}
                  disabled={readOnly}
                  className={inputCls}
                >
                  {(['Adult', 'Child', 'Infant'] as const).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </Field>

              <Field label="Gender">
                <select
                  value={p.gender}
                  onChange={(e) => updatePax(idx, 'gender', e.target.value as BookingPax['gender'])}
                  disabled={readOnly}
                  className={inputCls}
                >
                  {(['Male', 'Female', 'Other'] as const).map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </Field>

              <Field label="First Name">
                <input
                  type="text"
                  value={p.first_name}
                  onChange={(e) => updatePax(idx, 'first_name', e.target.value)}
                  disabled={readOnly}
                  className={inputCls}
                />
              </Field>

              <Field label="Last Name">
                <input
                  type="text"
                  value={p.last_name}
                  onChange={(e) => updatePax(idx, 'last_name', e.target.value)}
                  disabled={readOnly}
                  className={inputCls}
                />
              </Field>

              <div className="col-span-2">
                <Field label="Middle Name">
                  <input
                    type="text"
                    value={p.middle_name || ''}
                    onChange={(e) => updatePax(idx, 'middle_name', e.target.value)}
                    disabled={readOnly}
                    className={inputCls}
                  />
                </Field>
              </div>

              <Field label="DOB (MM/DD/YYYY)">
                {readOnly ? (
                  <input type="text" value={p.dob || ''} disabled className={inputCls} />
                ) : (
                  <DateInput className={inputCls} value={p.dob || ''} onChange={(v) => updatePax(idx, 'dob', v)} />
                )}
              </Field>

              <Field label="Passport Number">
                <input
                  type="text"
                  value={p.passport_number || ''}
                  onChange={(e) => updatePax(idx, 'passport_number', e.target.value)}
                  disabled={readOnly}
                  className={inputCls}
                />
              </Field>

              <Field label="PID">
                {readOnly ? (
                  <input type="text" value={p.pid || ''} disabled className={inputCls} />
                ) : (
                  <DateInput className={inputCls} value={p.pid || ''} onChange={(v) => updatePax(idx, 'pid', v)} />
                )}
              </Field>

              <Field label="PED">
                {readOnly ? (
                  <input type="text" value={p.ped || ''} disabled className={inputCls} />
                ) : (
                  <DateInput className={inputCls} value={p.ped || ''} onChange={(v) => updatePax(idx, 'ped', v)} />
                )}
              </Field>
            </div>
          </div>
        ))}
      </div>

      {!readOnly && (
        <div className="mt-6 flex justify-center sm:justify-end">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5
                       bg-[rgb(97,118,101)] text-white text-sm font-medium
                       rounded-lg hover:bg-[rgb(80,100,85)]
                       active:scale-[0.98] transition
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            {saving ? 'Saving...' : 'Update Pax Info'}
          </button>
        </div>
      )}
    </div>
  </div>
);
};

export default PassengerInfoTab;
