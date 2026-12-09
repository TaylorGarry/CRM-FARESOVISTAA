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
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border transition
          active:scale-[0.97] cursor-pointer ${
          isEnabled
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
            : 'bg-gray-50 text-black border-gray-200 hover:bg-gray-100'
        }`}
        aria-label={`Status: ${status}`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isEnabled ? 'bg-emerald-500' : 'bg-gray-400'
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
        focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(97,118,101)]/40 focus-visible:ring-offset-2
        ${isEnabled ? 'bg-[rgb(97,118,101)]' : 'bg-gray-300'}`}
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
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
      isEnabled
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-gray-50 text-black border-gray-200'
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${
        isEnabled ? 'bg-emerald-500' : 'bg-gray-400'
      }`}
    />
    {status}
  </span>
);
};