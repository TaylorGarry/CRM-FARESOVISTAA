import React, { type ReactNode, useEffect } from 'react';

interface MasterFormProps {
  title: string;
  children: ReactNode;
  onSubmit: (e: React.FormEvent) => void;
  onCancel?: () => void;
  submitLabel?: string;
  isSubmitting?: boolean;
  isEdit?: boolean;
}

export const MasterForm: React.FC<MasterFormProps> = ({
  title, children, onSubmit, onCancel, submitLabel = 'Save', isSubmitting = false, isEdit = false,
}) => {
  useEffect(() => {
    if (isEdit) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isEdit]);

  return (
  <div className="bg-white rounded-lg border border-gray-200 mb-5">
    {/* Solid accent bar */}
    <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />

    <div className="p-4 sm:p-6">
      {/* Header with icon badge */}
      <div className="flex items-center gap-2.5 mb-4">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={isEdit
                ? 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z'
                : 'M12 4v16m8-8H4'}
            />
          </svg>
        </span>
        <h3 className="text-xs sm:text-sm font-semibold text-black uppercase tracking-wide">
          {isEdit ? `Edit ${title}` : `Add New ${title}`}
        </h3>
      </div>

      <div className="border-t border-dashed border-gray-200 mb-5" />

      <form onSubmit={onSubmit} className="space-y-4">
        {children}

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-gray-200">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5
                         bg-white border border-gray-200 text-black text-sm font-medium rounded-lg
                         hover:bg-gray-50 active:scale-[0.98] transition"
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5
                       bg-[rgb(97,118,101)] text-white text-sm font-medium rounded-lg
                       hover:bg-[rgb(80,100,85)]
                       active:scale-[0.98] transition
                       disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Saving...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                {submitLabel}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  </div>
);
};
