import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from "./contexts/AuthContext.tsx";
import { BookingLockProvider } from "./Components/Bookings/BookingLockContext.tsx";
import LockGuardProvider from "./contexts/LockGuardProvider.tsx";
import ProtectedRoute from "./Components/common/ProtectedRoute.tsx";
import Header from "./Components/Header.tsx";
import Sidebar from "./Components/Sidebar.tsx";
import Login from "./Components/Login.tsx";
import ForgotPassword from "./Components/ForgotPassword.tsx";
import ForgotPasswordSuccess from "./Components/ForgotPasswordSuccess.tsx";
import ForgotPasswordError from "./Components/ForgotPasswordError.tsx";
import ResetPassword from "./Components/ResetPassword.tsx";
import ChangePassword from "./Components/ChangePassword.tsx";
import Dashboard from "./Components/dashboard/Dashboard.tsx";
import CreateUser from "./Components/userAccessManager/CreateUser.tsx";
import CreateRole from "./Components/userAccessManager/CreateRole.tsx";
import RolePermission from "./Components/userAccessManager/RolePermission.tsx";
import IpRestriction from "./Components/IpRestriction/IpRestrictionPage.tsx";
import PermissionRoute from "./Components/common/PermissionRoute.tsx";
import AdminRoute from "./Components/common/AdminRoute.tsx";
import { BookingTypes } from './Components/MangeMasters/BookingTypes.tsx';
import { Currencies } from './Components/MangeMasters/Currencies.tsx';
import { Sources } from './Components/MangeMasters/Sources.tsx';
import { CardTypes } from './Components/MangeMasters/CardTypes.tsx';
import { EmailTemplates } from './Components/MangeMasters/EmailTemplates.tsx';
import { SaleTypes } from './Components/MangeMasters/SaleTypes.tsx';
import { Merchants } from './Components/MangeMasters/Merchants.tsx';
import BookingForm from './Components/Bookings/BookingForm.tsx';
import BookingsList from './Components/Bookings/BookingList.tsx';
import BookingDetail from "./Components/Bookings/BookingDetail.tsx";
import BookingEmailPage from "./Components/Bookings/BookingEmailPage.tsx";
import AssignmentForm from './Components/Bookings/AssignmentForm.tsx';
import TicketingPage from './Components/Bookings/TicketingPage.tsx';
import AssignmentsList from './Components/Bookings/AssignmentsList.tsx';
import BookingWorkLogPage from './Components/Bookings/BookingWorkLogPage.tsx';
import CcaPage from './Components/Bookings/CcaPage.tsx';
import CustomerPaymentPage from './Components/Bookings/CustomerPaymentPage.tsx';
import { AssignBookingStatusPage } from './Components/MangeMasters/AssignBookingStatus.tsx';
import BreakType from './Components/Break/BreakType.tsx';
import { RaiseCardRequestPage, CardAccessLogPage, SupervisorOtpPage } from './Components/Bookings/CardAccessPages.tsx';

const AutofillGuard: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    // Keep browser-saved credentials available on sign-in, but suppress them on
    // the rest of the app's booking, customer, and admin forms.
    if (pathname.replace(/\/+$/, '') === '/login') return;

    const disableAutofill = () => {
      document.querySelectorAll<HTMLFormElement>('form').forEach((form) => {
        form.setAttribute('autocomplete', 'off');
      });

      document.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
        if (['button', 'checkbox', 'file', 'hidden', 'radio', 'reset', 'submit'].includes(input.type)) return;
        input.setAttribute('autocomplete', input.type === 'password' ? 'new-password' : 'off');
      });

      document.querySelectorAll<HTMLTextAreaElement | HTMLSelectElement>('textarea, select').forEach((field) => {
        field.setAttribute('autocomplete', 'off');
      });
    };

    disableAutofill();
    const observer = new MutationObserver(disableAutofill);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname]);

  return null;
};

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  return (
    <Router>
      <AutofillGuard />
      <AuthProvider>
        <BookingLockProvider>
          <LockGuardProvider>
            <Toaster position="top-right" />
            <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/forgot-password-success" element={<ForgotPasswordSuccess />} />
            <Route path="/forgot-password-error" element={<ForgotPasswordError />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Protected routes */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <div className="min-h-screen bg-[#f7f8fc]">
                    <Header
                      isSidebarOpen={isSidebarOpen}
                      setIsSidebarOpen={setIsSidebarOpen}
                    />
                    <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
                    <main
                      className={`app-main transition-all duration-200 ${isSidebarOpen ? 'lg:ml-59' : 'lg:ml-18'} min-h-screen px-4 pb-8 pt-15 sm:px-6 lg:px-8`}
                    >
                      <Routes>
                        <Route path="/dashboard" element={<PermissionRoute><Dashboard /></PermissionRoute>} />
                        <Route path="/change-password" element={<AdminRoute><ChangePassword /></AdminRoute>} />

                        {/* User access */}
                        <Route path="/user-access/create-user" element={<PermissionRoute><CreateUser /></PermissionRoute>} />
                        <Route path="/user-access/create-role" element={<PermissionRoute><CreateRole /></PermissionRoute>} />
                        <Route path="/user-access/role-permission" element={<PermissionRoute><RolePermission /></PermissionRoute>} />
                        <Route path="/users/create" element={<PermissionRoute><CreateUser /></PermissionRoute>} />
                        <Route path="/users/roles" element={<PermissionRoute><CreateRole /></PermissionRoute>} />
                        <Route path="/users/permissions" element={<PermissionRoute><RolePermission /></PermissionRoute>} />
                        <Route path="/users/ip-restriction" element={<PermissionRoute><IpRestriction /></PermissionRoute>} />

                        {/* Masters */}
                        <Route path="/master/booking-types" element={<BookingTypes />} />
                        <Route path="/master/currencies" element={<Currencies />} />
                        <Route path="/master/sources" element={<Sources />} />
                        <Route path="/master/card-types" element={<CardTypes />} />
                        <Route path="/master/email-templates" element={<EmailTemplates />} />
                        <Route path="/master/sale-types" element={<SaleTypes />} />
                        <Route path="/master/assign-booking-status" element={<AssignBookingStatusPage />} />
                        <Route path="/master/merchants" element={<Merchants />} />

                        {/* Bookings */}
                        <Route path="/bookings/all" element={<PermissionRoute><BookingsList /></PermissionRoute>} />
                        <Route path="/bookings/upcoming-travels" element={<PermissionRoute><BookingsList upcoming /></PermissionRoute>} />
                        <Route path="/bookings/new" element={<PermissionRoute><BookingForm /></PermissionRoute>} />
                        <Route path="/bookings/edit/:id" element={<PermissionRoute><BookingForm /></PermissionRoute>} />
                        <Route path="/bookings/view/:id" element={<PermissionRoute><BookingDetail /></PermissionRoute>} />
                        <Route path="/bookings/:id/email" element={<BookingEmailPage />} />
                        <Route path="/mailconfig" element={<BookingEmailPage />} />
                        <Route path="/bookings/assign/:id" element={<PermissionRoute><AssignmentForm /></PermissionRoute>} />
                        <Route path="/bookings/ticketing/:id" element={<PermissionRoute><TicketingPage /></PermissionRoute>} />
                        <Route path="/bookings/assignments" element={<PermissionRoute><AssignmentsList /></PermissionRoute>} />
                        <Route path="/bookings/working-log" element={<PermissionRoute><BookingWorkLogPage /></PermissionRoute>} />
                        <Route path="/card-access/raise" element={<PermissionRoute><RaiseCardRequestPage /></PermissionRoute>} />
                        <Route path="/admin/card-access-log" element={<AdminRoute><CardAccessLogPage /></AdminRoute>} />
                        <Route path="/card-access/verify" element={<SupervisorOtpPage />} />
                        <Route path="/bookings/:id/cca" element={<PermissionRoute><CcaPage /></PermissionRoute>} />

                        <Route path="/break-tracker/activity-type" element={<BreakType />} />
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      </Routes>
                    </main>
                  </div>
                </ProtectedRoute>
              }
            />
            <Route path="/cca/:token" element={<CcaPage publicMode />} />
            <Route path="/customer-payment/:token" element={<CustomerPaymentPage />} />
            </Routes>
          </LockGuardProvider>
        </BookingLockProvider>
      </AuthProvider>
    </Router>
  );
};

export default App;





// import React, { useState } from 'react';
// import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
// import { AuthProvider } from "./contexts/AuthContext.tsx";
// import ProtectedRoute from "./Components/common/ProtectedRoute.tsx";
// import Header from "./Components/Header.tsx";
// import Sidebar from "./Components/Sidebar.tsx";
// import Login from "./Components/Login.tsx";
// import ForgotPassword from "./Components/ForgotPassword.tsx";
// import ForgotPasswordSuccess from "./Components/ForgotPasswordSuccess.tsx";
// import ForgotPasswordError from "./Components/ForgotPasswordError.tsx";
// import ResetPassword from "./Components/ResetPassword.tsx";
// import ChangePassword from "./Components/ChangePassword.tsx";
// import Dashboard from "./Components/dashboard/Dashboard.tsx";
// import CreateUser from "./Components/userAccessManager/CreateUser.tsx";
// import CreateRole from "./Components/userAccessManager/CreateRole.tsx";
// import RolePermission from "./Components/userAccessManager/RolePermission.tsx";
// import IpRestriction from "./Components/IpRestriction/IpRestrictionPage.tsx";
// import PermissionRoute from "./Components/common/PermissionRoute.tsx";
// import AdminRoute from "./Components/common/AdminRoute.tsx";
// import { BookingTypes } from './Components/MangeMasters/BookingTypes.tsx';
// import { Currencies } from './Components/MangeMasters/Currencies.tsx';
// import { Sources } from './Components/MangeMasters/Sources.tsx';
// import { CardTypes } from './Components/MangeMasters/CardTypes.tsx';
// import { EmailTemplates } from './Components/MangeMasters/EmailTemplates.tsx';
// import { SaleTypes } from './Components/MangeMasters/SaleTypes.tsx';
// import BookingForm from './Components/Bookings/BookingForm.tsx';
// import BookingsList from './Components/Bookings/BookingList.tsx';
// import { AssignBookingStatusPage } from './Components/MangeMasters/AssignBookingStatus.tsx';

// const App: React.FC = () => {
//   const [isSidebarOpen, setIsSidebarOpen] = useState(true);

//   return (
//     <Router>
//       <AuthProvider>
//         <Routes>
//           {/* Public routes */}
//           <Route path="/login" element={<Login />} />
//           <Route path="/forgot-password" element={<ForgotPassword />} />
//           <Route path="/forgot-password-success" element={<ForgotPasswordSuccess />} />
//           <Route path="/forgot-password-error" element={<ForgotPasswordError />} />
//           <Route path="/reset-password" element={<ResetPassword />} />

//           {/* Protected routes */}
//           <Route
//             path="/*"
//             element={
//               <ProtectedRoute>
//                 <div className="min-h-screen bg-slate-50">
//                   <Header
//                     isSidebarOpen={isSidebarOpen}
//                     setIsSidebarOpen={setIsSidebarOpen}
//                   />
//                   <Sidebar isOpen={isSidebarOpen} />
//                   <main
//                     className={`transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'
//                       } min-h-screen px-4 py-6 pt-16 lg:px-8 bg-slate-50`}
//                   >
//                     <Routes>
//                       <Route path="/dashboard" element={<PermissionRoute><Dashboard /></PermissionRoute>} />
//                       <Route path="/change-password" element={<AdminRoute><ChangePassword /></AdminRoute>} />
//                       {/* Use exact paths for each route */}
//                       <Route path="/user-access/create-user" element={<PermissionRoute><CreateUser /></PermissionRoute>} />
//                       <Route path="/user-access/create-role" element={<PermissionRoute><CreateRole /></PermissionRoute>} />
//                       <Route path="/user-access/role-permission" element={<PermissionRoute><RolePermission /></PermissionRoute>} />
//                       <Route path="/users/create" element={<PermissionRoute><CreateUser /></PermissionRoute>} />
//                       <Route path="/users/roles" element={<PermissionRoute><CreateRole /></PermissionRoute>} />
//                       <Route path="/users/permissions" element={<PermissionRoute><RolePermission /></PermissionRoute>} />
//                       {/* ===== NEW: IP Restriction route ===== */}
//                       <Route path="/users/ip-restriction" element={<PermissionRoute><IpRestriction /></PermissionRoute>} />
//                       {/* ===== END NEW ===== */}
//                       <Route path="/master/booking-types" element={<BookingTypes />} />
//                       <Route path="/master/currencies" element={<Currencies />} />
//                       <Route path="/master/sources" element={<Sources />} />
//                       <Route path="/master/card-types" element={<CardTypes />} />
//                       <Route path="/master/email-templates" element={<EmailTemplates />} />
//                       <Route path="/master/sale-types" element={<SaleTypes />} />
//                       <Route path="/master/assign-booking-status" element={<AssignBookingStatusPage />} />
//                       <Route path="/bookings/all" element={<PermissionRoute><BookingsList /></PermissionRoute>} />
//                       <Route path="/bookings/new" element={<PermissionRoute><BookingForm /></PermissionRoute>} />
//                       <Route path="/bookings/edit/:id" element={<PermissionRoute><BookingForm /></PermissionRoute>} />
//                       <Route path="/" element={<Navigate to="/dashboard" replace />} />
//                     </Routes>
//                   </main>
//                 </div>
//               </ProtectedRoute>
//             }
//           />
//         </Routes>
//       </AuthProvider>
//     </Router>
//   );
// };

// export default App;
