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
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4">
    <div className="w-full max-w-md rounded-lg bg-white border border-gray-200 shadow-xl overflow-hidden">

      {/* ---------- Header (success vs danger) ---------- */}
      <div
        className={`p-4 sm:p-5 border-b border-gray-200 ${
          success ? 'bg-gray-50' : 'bg-red-50'
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`inline-flex items-center justify-center w-9 h-9 rounded-lg shrink-0 ${
              success
                ? 'bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)]'
                : 'bg-red-100 text-red-600'
            }`}
          >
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
            <h3 className="text-base sm:text-lg font-semibold text-black leading-tight">{title}</h3>
            <p className="text-[12px] text-black/60 mt-0.5">
              {success ? 'Action completed' : 'This action cannot be undone'}
            </p>
          </div>
        </div>
      </div>

      {/* ---------- Body ---------- */}
      <div className="p-4 sm:p-5">
        <p className="text-sm text-black leading-relaxed whitespace-pre-line">
          {message}
        </p>
      </div>

      {/* ---------- Footer ---------- */}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 px-4 sm:px-5 py-3 border-t border-gray-200 bg-gray-50">
        {!success && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2 rounded-lg
                       border border-gray-200 bg-white text-black text-sm font-medium
                       hover:bg-gray-50 active:scale-[0.98] transition"
          >
            {cancelLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onConfirm}
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg
                     text-white text-sm font-medium active:scale-[0.98] transition
                     ${
                       success
                         ? 'bg-[rgb(97,118,101)] hover:bg-[rgb(80,100,85)]'
                         : 'bg-red-600 hover:bg-red-700'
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