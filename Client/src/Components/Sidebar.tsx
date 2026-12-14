import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { hasRoutePermission, isAdminUser, loadRolePermission, loadUserPermission, normalizePath } from '../utils/permissions';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void; // used to close on mobile after clicking a link
}
interface MenuItem { title: string; icon: React.ReactNode; path?: string; subItems?: { title: string; path: string; featurePermission?: 'viewBookingWorkLog' | 'requestCardOtp'; adminOnly?: boolean }[]; }

const icon = (path: string) => (
  <svg className="size-[18px] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={path} />
  </svg>
);

const menuItems: MenuItem[] = [
  { title: 'Dashboard', path: '/dashboard', icon: icon('M3 12l2-2 7-7 7 7m-2-2v10a1 1 0 01-1 1h-3v-5H11v5H8a1 1 0 01-1-1V10') },
  { title: 'User Access Manager', icon: icon('M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2m7-8a4 4 0 100-8 4 4 0 000 8zm7-5a4 4 0 010 8m4 5v-2a4 4 0 00-3-3.87'), subItems: [{ title: 'Create User', path: '/users/create' }, { title: 'Create Role', path: '/users/roles' }, { title: 'Role & Permission', path: '/users/permissions' }] },
  { title: 'Manage Master', icon: icon('M4 7h16M4 12h16M4 17h16'), subItems: [{ title: 'Type of Booking', path: '/master/booking-types' }, { title: 'Currency Specification', path: '/master/currencies' }, { title: 'Charging Bifurcation', path: '/master/sources' }, { title: 'Card Type', path: '/master/card-types' }, { title: 'Email Template', path: '/master/email-templates' }, { title: 'Manage Sale Types', path: '/master/sale-types' }, { title: 'Assign Booking Status', path: '/master/assign-booking-status' }, { title: 'Merchants', path: '/master/merchants' }] },
  { title: 'Booking Management', icon: icon('M4 7a2 2 0 012-2h12a2 2 0 012 2v3a2 2 0 100 4v3a2 2 0 01-2 2H6a2 2 0 01-2-2v-3a2 2 0 100-4V7zM9 5v14'), subItems: [{ title: 'All Bookings', path: '/bookings/all' }, { title: 'Upcoming Travels', path: '/bookings/upcoming-travels' }, { title: 'Add Booking', path: '/bookings/new' }, { title: 'Assignments', path: '/bookings/assignments' }, { title: 'Pending Holds', path: '/bookings/holds' }, { title: 'Booking Work Log', path: '/bookings/working-log', featurePermission: 'viewBookingWorkLog' }] },
  { title: 'Card Access', icon: icon('M12 11V7a4 4 0 118 0v4m-9 0h10a2 2 0 012 2v7H7v-7a2 2 0 012-2zm4 4v2'), subItems: [{ title: 'Raise Request', path: '/card-access/raise', featurePermission: 'requestCardOtp' }, { title: 'Log of Request OTP', path: '/admin/card-access-log', adminOnly: true }] },
  { title: 'IP Restrictions', icon: icon('M12 2l8 3v6c0 5-3.5 9.5-8 11-4.5-1.5-8-6-8-11V5l8-3zm-3 10l2 2 4-4'), subItems: [{ title: 'IP Restriction', path: '/users/ip-restriction' }] },
  { title: 'Break Tracker', icon: icon('M3 9a2 2 0 012-2h3l1-2h6l1 2h3a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9zm9 2a3 3 0 100 6 3 3 0 000-6z'), subItems: [{ title: 'Activity Type', path: '/break-tracker/activity-type' }, { title: 'Break Tracker', path: '/break-tracker/tracker' }] },
  { title: 'Attendance System', icon: icon('M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'), subItems: [{ title: 'Attendance Logs', path: '/attendance/logs' }, { title: 'Summary', path: '/attendance/summary' }] },
];

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const location = useLocation();
  const sidebarRef = useRef<HTMLElement>(null);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const [visibleMenuItems, setVisibleMenuItems] = useState<MenuItem[]>(menuItems);
  const [hovered, setHovered] = useState<string | null>(null);
  const [hoverTop, setHoverTop] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if ((event.target as Element).closest('[data-sidebar-toggle]')) return;
      if (!sidebarRef.current?.contains(event.target as Node)) onClose();
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isAdminUser(user)) {
      loadRolePermission(user).then(permission => setVisibleMenuItems(
        menuItems.map(item => ({
          ...item,
          subItems: item.subItems?.filter(sub => !sub.featurePermission || Boolean(permission?.[sub.featurePermission])),
        }))
      )).catch(() => setVisibleMenuItems(menuItems.filter(item => item.title !== 'Booking Management')));
      return;
    }
    loadUserPermission(user).then((permissions) => {
      if (!permissions) return setVisibleMenuItems([]);
      setVisibleMenuItems(
        menuItems.flatMap(item => {
          if (item.title === 'Dashboard' && !permissions.dashboardAllowed) return [];
          if (!item.subItems) return [item];
          const subItems = item.subItems.filter(sub => sub.adminOnly ? false : sub.featurePermission
            ? Boolean(permissions.permission[sub.featurePermission])
            : permissions.allowedPaths.has(normalizePath(sub.path)) || hasRoutePermission(permissions.allowedPaths, sub.path));
          return subItems.length ? [{ ...item, subItems }] : [];
        })
      );
    }).catch(() => setVisibleMenuItems([]));
  }, [user, user?.user_role]);

  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setHovered(null), 300);
  };
  const show = (title: string, top?: number) => {
    if (timer.current) clearTimeout(timer.current);
    if (top !== undefined) setHoverTop(top);
    setHovered(title);
  };

const navItemBase =
  'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors ' +
  'text-black hover:bg-gray-100';
const navItemActive = 'bg-[rgb(97,118,101)] text-white hover:bg-[rgb(80,100,85)] hover:text-black';
const handleLinkClick = () => {
  if (window.matchMedia('(max-width: 767px)').matches) onClose();
};

return (
  <>
    {/* Mobile backdrop — only shows when open on small screens */}
    {isOpen && (
      <div
        className="fixed inset-0 top-16 z-30 bg-gray-900/40 md:hidden"
        onClick={onClose}
      />
    )}

    <aside
      ref={sidebarRef}
      className={`
        fixed left-0 top-16 bottom-0 z-40 overflow-y-auto bg-white border-r border-gray-200
        transition-transform duration-300 ease-in-out
        w-[236px]
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 md:transition-[width] md:top-[64px]
        ${isOpen ? 'md:w-[236px]' : 'md:w-[72px]'}
      `}
    >
      <div className="px-3 py-5">
        <p className={`px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-black/50 ${!isOpen ? 'sr-only' : ''}`}>
          Workspace
        </p>

        <nav className="space-y-1">
          {visibleMenuItems.map(item => {
            const nested = Boolean(item.subItems?.length);
            const activeSubItem = item.subItems?.some(sub => {
              const subPath = normalizePath(sub.path);
              const currentPath = normalizePath(location.pathname);
              return currentPath === subPath || currentPath.startsWith(`${subPath}/`);
            }) ?? false;
            const expanded = Boolean(openMenus[item.title] || (isOpen && activeSubItem));

            return (
              <div
                key={item.title}
                className="relative"
                onMouseEnter={e => !isOpen && show(item.title, e.currentTarget.getBoundingClientRect().top)}
                onMouseLeave={() => !isOpen && hide()}
              >
                {nested ? (
                  <button
                    className={`${navItemBase} w-full ${activeSubItem ? navItemActive : expanded ? 'bg-gray-100' : ''}`}
                    onClick={() => setOpenMenus(old => ({ ...old, [item.title]: !old[item.title] }))}
                    title={!isOpen ? item.title : undefined}
                  >
                    <span className="shrink-0 text-gray-500 group-hover:text-black transition-colors">
                      {item.icon}
                    </span>
                    {isOpen && (
                      <>
                        <span className="truncate text-left">{item.title}</span>
                        <svg
                          className={`ml-auto size-3.5 shrink-0 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
                          fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
                        </svg>
                      </>
                    )}
                  </button>
                ) : (
                  <NavLink
                    to={item.path || '#'}
                    onClick={handleLinkClick}
                    title={!isOpen ? item.title : undefined}
                    className={({ isActive }) => `${navItemBase} ${isActive ? navItemActive : ''} ${!isOpen ? 'justify-center' : ''}`}
                  >
                    <span className={`shrink-0 transition-colors ${!isOpen ? '' : 'text-gray-500 group-hover:text-black'}`}>
                      {item.icon}
                    </span>
                    {isOpen && <span className="truncate">{item.title}</span>}
                  </NavLink>
                )}

                {nested && expanded && isOpen && (
                  <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-gray-100 pl-3">
                    {item.subItems?.map(sub => (
                      <NavLink
                        key={sub.path}
                        to={sub.path}
                        onClick={handleLinkClick}
                        className={({ isActive }) =>
                          `block rounded-md px-3 py-2 text-[12px] font-medium transition-colors ${
                            isActive
                              ? 'bg-[rgb(97,118,101)]/10 text-black font-semibold'
                              : 'text-black hover:bg-gray-100'
                          }`
                        }
                      >
                        {sub.title}
                      </NavLink>
                    ))}
                  </div>
                )}

              </div>
            );
          })}
        </nav>
      </div>
    </aside>
      {!isOpen && hovered && createPortal(
        (() => {
          const item = visibleMenuItems.find(menuItem => menuItem.title === hovered);
          if (!item?.subItems?.length) return null;
          return (
            <div
              className="fixed left-[72px] z-[60] w-60 rounded-lg border border-gray-200 bg-white p-2 shadow-lg"
              style={{ top: hoverTop }}
              onMouseEnter={() => show(item.title)}
              onMouseLeave={hide}
            >
              <p className="border-b border-gray-100 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-black/60">
                {item.title}
              </p>
              {item.subItems.map(sub => (
                <NavLink
                  key={sub.path}
                  to={sub.path}
                  onClick={handleLinkClick}
                  className={({ isActive }) =>
                    `block rounded-md px-3 py-2 text-[12px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[rgb(97,118,101)]/10 text-black font-semibold'
                        : 'text-black hover:bg-gray-100'
                    }`
                  }
                >
                  {sub.title}
                </NavLink>
              ))}
            </div>
          );
        })(),
        document.body
      )}
  </>
);
};

export default Sidebar;
