import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookingApi, type CcaData } from '../../../services/bookingApi';
import { useAuth } from '../../../hooks/useAuth';
import { isAdminUser } from '../../../utils/permissions';

const CcaSummaryTab: React.FC<{ bookingId: string }> = ({ bookingId }) => {
  const { user } = useAuth();
  const isAdmin = isAdminUser(user);
  const [data, setData] = useState<CcaData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await bookingApi.getCca(bookingId);
        if (active) setData(response.data.data);
      } catch (error: any) {
        if (active) toast.error(error?.response?.data?.message || 'Failed to load CCA details');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [bookingId]);

  /* ---------- Loading state ---------- */
  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
        <div className="p-6 flex items-center gap-3 text-sm text-slate-500">
          <svg className="w-4 h-4 animate-spin text-sky-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Loading CCA details...
        </div>
      </div>
    );
  }

  /* ---------- Empty state ---------- */
  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
        <div className="p-6 flex items-center gap-3 text-sm text-slate-500">
          <svg className="w-5 h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
          </svg>
          CCA details unavailable.
        </div>
      </div>
    );
  }

  const { cca } = data;

  /* Status badge helper */
  const statusStyles =
    cca.status === 'DONE'
      ? { wrap: 'border-emerald-200 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' }
      : cca.status === 'SENT'
        ? { wrap: 'border-amber-200 bg-amber-50 text-amber-700', dot: 'bg-amber-500' }
        : { wrap: 'border-slate-200 bg-slate-50 text-slate-500', dot: 'bg-slate-400' };

  /* Small definition field */
  const Field: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
        {label}
      </p>
      <p className="text-[13px] font-medium text-slate-800 break-words">{value}</p>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* ---------- Card details ---------- */}
      <section className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm">
        <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2 min-w-0">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 10h18M7 15h1m4 0h1m4 0h1M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-800">Credit Card Authorization</h2>
                <p className="mt-1 text-xs text-slate-500">Sensitive card data is masked for employee viewing.</p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusStyles.wrap}`}
            >
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${statusStyles.dot}`} />
              {cca.status}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Cardholder" value={cca.cardholder_name || '-'} />
            <Field label="Card Type" value={cca.card_type || '-'} />
            <Field
              label="Card"
              value={
                cca.card_last4 ? (
                  <span className="font-mono">•••• •••• •••• {cca.card_last4}</span>
                ) : (
                  '-'
                )
              }
            />
            <Field
              label="Expiration"
              value={
                cca.expiration_month && cca.expiration_year
                  ? `${cca.expiration_month}/${cca.expiration_year}`
                  : '-'
              }
            />
            <Field label="Contact" value={cca.contact_no || '-'} />
            <Field
              label="Customer Email"
              value={cca.customer_email || data.booking.email || '-'}
            />
          </div>

          {cca.billing_address && (
            <div className="mt-3 rounded-lg bg-slate-50 border border-slate-100 p-3">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-0.5">
                Billing Address
              </p>
              <p className="text-[13px] text-slate-800 leading-relaxed break-words">
                {cca.billing_address}
              </p>
            </div>
          )}

          {cca.remarks && (
            <div className="mt-3 rounded-lg bg-amber-50/60 border border-amber-100 p-3">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-amber-700 mb-0.5">
                Remarks
              </p>
              <p className="text-[13px] text-slate-800 leading-relaxed break-words">
                {cca.remarks}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ---------- Supporting documents (admin only) ---------- */}
      {isAdmin && (
        <section className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

          <div className="p-4 sm:p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-sky-50 text-sky-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </span>
              <h2 className="text-[12px] sm:text-[13px] font-bold text-slate-700 uppercase tracking-wide">
                Supporting Documents
              </h2>
            </div>

            {cca.supporting_documents && cca.supporting_documents.length > 0 ? (
              <div className="mt-1 space-y-2">
                {cca.supporting_documents.map((document) => (
                  <a
                    key={document.url}
                    href={document.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm
                               text-sky-700 hover:bg-sky-50 hover:border-sky-300 transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <svg className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                      <span className="truncate">{document.name}</span>
                    </span>
                    <span className="shrink-0 inline-flex items-center gap-1 text-xs text-slate-400 group-hover:text-sky-600">
                      Open
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-slate-500">No supporting documents uploaded.</p>
            )}
          </div>
        </section>
      )}

      {/* ---------- Signature ---------- */}
      {cca.signature_data && (
        <section className="relative overflow-hidden bg-white border border-slate-200 rounded-xl shadow-sm">
          <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

          <div className="p-4 sm:p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-sky-50 text-sky-600 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </span>
              <h2 className="text-[12px] sm:text-[13px] font-bold text-slate-700 uppercase tracking-wide">
                Customer Signature
              </h2>
            </div>

            <div className="mt-1 inline-block rounded-lg border border-slate-200 bg-slate-50 p-2">
              <img
                src={cca.signature_data}
                alt="Customer signature"
                className="max-w-full sm:max-w-xs h-auto rounded"
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default CcaSummaryTab;