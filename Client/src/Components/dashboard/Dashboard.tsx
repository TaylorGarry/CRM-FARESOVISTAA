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
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-5 sm:p-8 shadow-md mt-2">
        <div className="pointer-events-none absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute right-16 top-20 w-28 h-28 rounded-full bg-white/10" />

        <div className="relative">
          <p className="mb-2 text-[10px] sm:text-[11px] font-bold tracking-[0.25em] text-white/75 uppercase">
            Operations Control Center
          </p>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-tight">
            Welcome back,{' '}
            <span className="text-amber-200">
              {user?.user_name || user?.user_login || 'User'}
            </span>
            !
          </h1>
          <p className="mt-2 text-[13px] sm:text-sm leading-relaxed text-white/85 max-w-2xl">
            Your airline operations workspace is fully synced and operational.
          </p>
        </div>
      </div>

      {/* ---------- Stats grid ---------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="relative overflow-hidden rounded-xl bg-white border border-slate-200 shadow-sm
                       transition-all hover:border-sky-300 hover:shadow-md group"
          >
            <div className="h-1 w-full bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />

            <div className="p-5 sm:p-6 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-800">
                  {stat.value}
                </p>
              </div>

              <div className="grid place-items-center w-11 h-11 sm:w-12 sm:h-12 rounded-xl shrink-0
                              bg-sky-50 text-sky-600 ring-1 ring-sky-100
                              group-hover:bg-sky-100 group-hover:ring-sky-200 transition-colors">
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