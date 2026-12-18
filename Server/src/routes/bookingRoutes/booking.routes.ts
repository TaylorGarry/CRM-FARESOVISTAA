// import { Router } from 'express';
// import {
//   createBooking,
//   getBookings,
//   getBookingById,
//   updateBooking,
//   updateBookingStatus,
//   deleteBooking,
// } from "../../controllers/BookingManagement/bookings.controller";

// const router = Router();

// router.post('/', createBooking);
// router.get('/', getBookings);
// router.get('/:id', getBookingById);
// router.put('/:id', updateBooking);
// router.patch('/:id/status', updateBookingStatus);
// router.delete('/:id', deleteBooking);

// export default router;




import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import { listCardAccessOptions, listCardAccessRequests, listMyCardAccessRequests, listRequestableCardRecords, requestCardAccess, revokeCardAccess, verifyCardAccessOtp } from '../../controllers/BookingManagement/cardAccess.controller';
import { sendBookingEmail, listBookingEmails } from '../../controllers/BookingManagement/bookingEmail.controller';
import { validateCard } from '../../controllers/BookingManagement/cardValidation.controller';
import {
  // existing
  createBooking,
  downloadBookings,
  getBookings,
  getBookingById,
  updateBooking,
  updateBookingStatus,
  deleteBooking,

  // lock
  lockBooking,
  getMyLock,
  addRemark,
  forceUnlock,

  // history
  getBookingHistory,
  getBookingWorkLog,
  getBookingMetrics,
  getDashboardData,
  getBookingAssignments,
  createBookingAssignment,
  listBookingAssignments,

  // per-tab PATCH
  updateSearchInfo,
  updateBookingInfo,
  updateTicketingInfo,
  updateItinerary,
  updateContactInfo,
  updatePaxInfo,
  updatePaymentInfo,
} from '../../controllers/BookingManagement/bookings.controller';

const router = Router();

router.get('/card-access/options', authMiddleware, listCardAccessOptions);
router.get('/card-access/records', authMiddleware, listRequestableCardRecords);
router.get('/card-access/mine', authMiddleware, listMyCardAccessRequests);
router.get('/card-access/requests', authMiddleware, listCardAccessRequests);
router.post('/card-access/requests', authMiddleware, requestCardAccess);
router.patch('/card-access/requests/:id/revoke', authMiddleware, revokeCardAccess);
router.post('/card-access/requests/:id/verify', authMiddleware, verifyCardAccessOtp);

/* ------------------------------------------------------------------ */
/* Lock — must come BEFORE /:id to avoid matching "/my-lock" as :id    */
/* ------------------------------------------------------------------ */

router.get('/my-lock', getMyLock);

/* Assignment APIs are authenticated and append-only for new assignments. */
router.post('/assignments', authMiddleware, createBookingAssignment);
router.get('/assignments', authMiddleware, listBookingAssignments);
router.get('/working-log', authMiddleware, getBookingWorkLog);
router.get('/metrics', authMiddleware, getBookingMetrics);
router.get('/dashboard-data', authMiddleware, getDashboardData);

/* ------------------------------------------------------------------ */
/* List + create                                                       */
/* ------------------------------------------------------------------ */

router.post('/validate-card', authMiddleware, validateCard);
router.post('/', createBooking);
router.get('/export', authMiddleware, downloadBookings);
router.get('/', getBookings);
router.post('/:id/emails', authMiddleware, sendBookingEmail);
router.get('/:id/emails', authMiddleware, listBookingEmails);

/* ------------------------------------------------------------------ */
/* Read one                                                            */
/* ------------------------------------------------------------------ */

router.get('/:id', getBookingById);

/* ------------------------------------------------------------------ */
/* Legacy full update (used by /bookings/edit/:id)                     */
/* ------------------------------------------------------------------ */

router.put('/:id', updateBooking);
router.patch('/:id/status', updateBookingStatus);
router.delete('/:id', deleteBooking);

/* ------------------------------------------------------------------ */
/* Lock acquire / release                                              */
/* ------------------------------------------------------------------ */

router.post('/:id/lock', lockBooking);

/**
 * Add remark — the ONLY way to release the lock.
 * Also writes a BookingHistory row (is_system = false).
 */
router.post('/:id/remarks', addRemark);

/**
 * Force unlock — admin only.
 * NOTE: without auth middleware this is currently open; add an admin
 * guard (e.g. isAdminRequest) when auth is wired in.
 */
router.post('/:id/force-unlock', forceUnlock);

/* ------------------------------------------------------------------ */
/* History + Assignments                                               */
/* ------------------------------------------------------------------ */

router.get('/:id/history', getBookingHistory);
router.get('/:id/assignments', authMiddleware, getBookingAssignments);

/* ------------------------------------------------------------------ */
/* Per-tab partial updates                                             */
/* ------------------------------------------------------------------ */

router.patch('/:id/search-info', updateSearchInfo);
router.patch('/:id/booking-info', updateBookingInfo);
router.patch('/:id/ticketing-info', updateTicketingInfo);
router.patch('/:id/itinerary', updateItinerary);
router.patch('/:id/contact-info', updateContactInfo);
router.patch('/:id/pax-info', updatePaxInfo);
router.patch('/:id/payment-info', updatePaymentInfo);

export default router;
