import React from 'react';

interface ActionModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  success?: boolean;
}

const ActionModal: React.FC<ActionModalProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  success = false,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl overflow-hidden">

        {/* ---------- Header (success vs danger) ---------- */}
        <div
          className={`relative overflow-hidden text-white p-4 sm:p-5 ${
            success
              ? 'bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700'
              : 'bg-gradient-to-br from-red-500 via-red-600 to-rose-700'
          }`}
        >
          <div className="pointer-events-none absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10" />
          <div className="relative flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 border border-white/25 shrink-0">
              {success ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 9v2m0 4h.01M4.293 15.293A1 1 0 014 14.586V6a2 2 0 012-2h12a2 2 0 012 2v8.586a1 1 0 01-.293.707l-6 6a1 1 0 01-1.414 0l-6-6z" />
                </svg>
              )}
            </span>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold leading-tight">{title}</h3>
              <p className="text-[12px] text-white/80 mt-0.5">
                {success ? 'Action completed' : 'This action cannot be undone'}
              </p>
            </div>
          </div>
        </div>

        {/* ---------- Body ---------- */}
        <div className="p-4 sm:p-5">
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
            {message}
          </p>
        </div>

        {/* ---------- Footer ---------- */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50/70">
          {!success && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg
                         border border-slate-300 bg-white text-slate-700 text-sm font-semibold
                         hover:bg-slate-50 active:scale-[0.98] transition-all"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg
                       text-white text-sm font-semibold shadow-sm active:scale-[0.98] transition-all
                       ${
                         success
                           ? 'bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 hover:shadow-md'
                           : 'bg-red-600 hover:bg-red-700 hover:shadow-md'
                       }`}
          >
            {success ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                OK
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ActionModal;