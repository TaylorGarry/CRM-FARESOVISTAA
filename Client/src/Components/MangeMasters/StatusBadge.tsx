import React from 'react';

interface StatusBadgeProps {
  status: 'Enabled' | 'Disabled';
  onToggle?: () => void;
  showToggle?: boolean;
  toggleStyle?: 'switch' | 'pill';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  onToggle,
  showToggle = false,
  toggleStyle = 'switch',
}) => {
  const isEnabled = status === 'Enabled';

  /* ---------- Interactive pill ---------- */
  if (showToggle && onToggle) {
    if (toggleStyle === 'pill') {
      return (
        <button
          type="button"
          onClick={onToggle}
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-all
            active:scale-[0.97] cursor-pointer ${
            isEnabled
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-300'
              : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
          }`}
          aria-label={`Status: ${status}`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isEnabled ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {status}
        </button>
      );
    }

    /* ---------- Interactive switch ---------- */
    return (
      <button
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent
          transition-colors duration-200 ease-in-out
          focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2
          ${isEnabled ? 'bg-sky-600' : 'bg-slate-300'}`}
        role="switch"
        aria-checked={isEnabled}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0
            transition duration-200 ease-in-out ${
            isEnabled ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    );
  }

  /* ---------- Read-only badge ---------- */
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
        isEnabled
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-slate-50 text-slate-500 border-slate-200'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isEnabled ? 'bg-emerald-500' : 'bg-slate-400'
        }`}
      />
      {status}
    </span>
  );
};