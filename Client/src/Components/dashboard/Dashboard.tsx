import React from 'react';
import { useAuth } from '../../hooks/useAuth';

const Dashboard: React.FC = () => {
  const { user } = useAuth();

const stats = [
  {
    label: 'Active Flights',
    value: '24',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
      </svg>
    ),
  },
  {
    label: 'Total Bookings',
    value: '1,284',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    label: 'On-Time Rate',
    value: '94.6%',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    label: 'Crew Members',
    value: '86',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

return (
  <div className="p-4 sm:p-6 space-y-4">

    {/* ---------- Welcome banner ---------- */}
    <div className="rounded-lg bg-white border border-gray-200 p-5 sm:p-8 mt-2">
      <p className="mb-2 text-[10px] sm:text-[11px] font-semibold tracking-[0.2em] text-black/60 uppercase">
        Operations Control Center
      </p>
      <h1 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-black leading-tight">
        Welcome back,{' '}
        <span className="text-[rgb(97,118,101)]">
          {user?.user_name || user?.user_login || 'User'}
        </span>
        !
      </h1>
      <p className="mt-2 text-[13px] sm:text-sm leading-relaxed text-black/60 max-w-2xl">
        Your airline operations workspace is fully synced and operational.
      </p>
    </div>

    {/* ---------- Stats grid ---------- */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-lg bg-white border border-gray-200 transition-colors hover:border-gray-300"
        >
          <div className="h-0.5 w-full bg-[rgb(97,118,101)]" />

          <div className="p-5 sm:p-6 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-black/60">
                {stat.label}
              </p>
              <p className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-black">
                {stat.value}
              </p>
            </div>

            <div className="grid place-items-center w-11 h-11 sm:w-12 sm:h-12 rounded-lg shrink-0
                            bg-[rgb(97,118,101)]/10 text-[rgb(97,118,101)] transition-colors">
              {stat.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);
};

export default Dashboard;