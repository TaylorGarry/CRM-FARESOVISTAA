import { api } from './api';

export interface BookingPax {
  type: 'Adult' | 'Child' | 'Infant';
  gender: 'Male' | 'Female' | 'Other';
  first_name: string;
  middle_name?: string;
  last_name: string;
  dob?: string;
  passport_number?: string;
  pid?: string;
  ped?: string;
}

export interface BookingRecord {
  _id: string;
  pnr: string;
  airline_pnr?: string;
  customer_name: string;
  email?: string;
  billing_phone?: string;
  alternate_phone?: string;
  pax: BookingPax[];
  trip_type: 'Oneway' | 'Roundtrip';
  from: string;
  destination: string;
  departure_date?: string;
  return_date?: string;
  reason_of_sale?: string;
  itinerary_html?: string;
  total_amount?: number;
  ticket_cost?: number;
  airline_fee?: number;
  mco?: number;
  currency: string;
  payment_entry_option?: 'SELF_FILL' | 'CUSTOMER_FILL';

  card_number?: string;
  cvv?: string;
  card_holder_name?: string;
  card_type?: string;
  card_expiry_month?: string;
  card_expiry_year?: string;
  cardAccessExpiresAt?: string | null;

  billing_address?: string;

  // structured address
  address?: string;
  address1?: string;
  country_code?: string;
  state?: string;
  city?: string;
  pincode?: string;

  // booking info extras
  booking_ip?: string;
  booking_date?: string | null;
  gk_pnr?: string;
  hk_pnr?: string;
  airline_name?: string;
  quoted_fare?: number;
  issuance_fee?: number;
  arc?: string;
  net_mco?: number;
  doi_doc?: string;
  merchant?: string;
  merchant_charge_percentage?: number;
  charged_on?: 'Total Amount' | 'Total Charged';
  ticketing_pax_count?: number;
  company_card?: string;
  transaction_id?: string;
  charged_time?: string;
  decline_time?: string;
  charged_merchant?: string;
  no_of_attempts?: number;

  booking_status: string;
  cca_status?: 'DRAFT' | 'SENT' | 'DONE' | 'NOT SENT';
  remarks?: string;

  // lock fields
  locked_by?: string | null;
  locked_by_login?: string | null;
  locked_by_name?: string | null;
  locked_at?: string | null;
  lock_session_id?: string | null;

  add_by?: string | null;
  assign_by?: string | null;
  assign_by_department?: string | null;
  assign_to?: string | null;
  assign_department?: string | null;
  add_date?: string;
  update_by?: string | null;
  update_date?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BookingPayload
  extends Omit<
    BookingRecord,
    | '_id'
    | 'add_by'
    | 'add_date'
    | 'update_by'
    | 'update_date'
    | 'createdAt'
    | 'updatedAt'
    | 'locked_by'
    | 'locked_by_login'
    | 'locked_by_name'
    | 'locked_at'
    | 'lock_session_id'
  > {}

/* ------------------------------------------------------------------ */
/* History + Assignment types                                          */
/* ------------------------------------------------------------------ */

export interface BookingHistoryRecord {
  _id: string;
  booking_id: string;
  pnr: string;
  booking_status: string;
  remarks: string;
  update_by: string;
  update_by_login: string;
  update_by_name: string;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface BookingAssignmentRecord {
  _id: string;
  booking_id: string;
  pnr: string;
  assign_by: string;
  assign_by_login: string;
  assign_by_name: string;
  department: string;
  assign_to: string;
  assign_to_login: string;
  assign_to_name: string;
  department_id?: string;
  booking_status: string;
  remarks: string;
  done_by?: string;
  done_by_login?: string;
  done_by_name?: string;
  handled: boolean;
  handled_at?: string | null;
  itinerary_html?: string;
  screenshot_url?: string;
  assign_date: string;
  created_at: string;
  updated_at: string;
  booking?: Pick<BookingRecord, '_id' | 'pnr' | 'itinerary_html'> | null;
}

export interface CcaContent {
  billing: string;
  supporting: string;
  terms: string[];
  travelerTerms: string;
  farePolicy: string;
  paymentPolicy: string[];
  creditDeclines: string;
  cancellations: string;
  finalText: string;
}

export interface CcaData {
  booking: Pick<BookingRecord,
    '_id' | 'pnr' | 'airline_pnr' | 'customer_name' | 'email' | 'billing_phone' | 'pax' | 'trip_type' |
    'from' | 'destination' | 'departure_date' | 'return_date' | 'itinerary_html' | 'total_amount' | 'currency' |
    'billing_address' | 'payment_entry_option' | 'card_number' | 'card_holder_name' | 'cvv' |
    'card_expiry_month' | 'card_expiry_year'
  > & { customer_email?: string };
  cca: { _id?: string; status: 'DRAFT' | 'SENT' | 'DONE'; payment_option?: 'SELF_PAYMENT' | 'GIVE_CARD_DETAILS'; customer_email?: string; passenger_names?: string[]; airline_pnr?: string; contact_no?: string; billing_address?: string; remarks?: string; signature_data?: string; customer_ip_address?: string; supporting_documents?: { name: string; url: string }[]; };
  content: CcaContent;
}

export interface CcaChange {
  field: string;
  label: string;
  old_value: string;
  new_value: string;
  changed_at: string;
}

export interface MyLockResponse {
  success: boolean;
  has_lock: boolean;
  lock: {
    booking_id: string;
    pnr: string;
    locked_at: string;
    session_id: string;
  } | null;
}

export interface LockAcquireResponse {
  success: boolean;
  locked: boolean;
  session_id?: string;
  locked_at?: string;
  locked_by?: string;
  locked_by_login?: string;
  locked_by_name?: string;
  code?: string;
  message?: string;
  other_lock?: { booking_id: string; pnr: string };
}

/* ------------------------------------------------------------------ */
/* Response envelopes                                                  */
/* ------------------------------------------------------------------ */

interface ListResponse {
  success: boolean;
  count: number;
  total: number;
  page: number;
  limit: number;
  data: BookingRecord[];
}

interface ItemResponse {
  success: boolean;
  message?: string;
  data: BookingRecord;
}

interface SimpleResponse {
  success: boolean;
  message: string;
}

interface HistoryListResponse {
  success: boolean;
  count: number;
  data: BookingHistoryRecord[];
}

interface AssignmentListResponse {
  success: boolean;
  count: number;
  total?: number;
  page?: number;
  limit?: number;
  data: BookingAssignmentRecord[];
}

export interface BookingWorkLogEntry {
  booking_id: string;
  pnr: string;
  booking_status: string;
  activity: string;
  department: string;
  person: string;
  details: string;
  happened_at: string;
}

export interface BookingWorkLogResponse {
  success: boolean;
  department: string;
  count: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: BookingWorkLogEntry[];
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

export const bookingApi = {
  getMetrics: (period: 'day' | 'month' | 'year', date: string) =>
    api.get<{ success: boolean; period: string; date: string; count: number; totalAmount: number; mco: number }>('/bookings/metrics', { params: { period, date } }),
  sendEmail: (id: string, payload: { to: string; template_id: string; cancellation_charge?: string; free_flow_text?: Record<string, string> }) =>
    api.post<{ success: boolean; data: BookingEmailRecord }>(`/bookings/${id}/emails`, payload),

  getEmails: (id: string) => api.get<{ success: boolean; data: BookingEmailRecord[] }>(`/bookings/${id}/emails`),
  getAll: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    pnr?: string;
    customer_name?: string;
    phone?: string;
    email?: string;
    user_agent?: string;
    booking_status?: string;
    upcoming_from?: string;
    from_date?: string;
    to_date?: string;
  }) => api.get<ListResponse>('/bookings', { params }),
  downloadBookings: (start: string, end: string) => api.get<Blob>('/bookings/export', {
    params: { start, end },
    responseType: 'blob',
  }),
  getBookingWorkLog: (params?: { page?: number; limit?: number }) => api.get<BookingWorkLogResponse>('/bookings/working-log', { params }),

  getById: (id: string) => api.get<ItemResponse>(`/bookings/${id}`),

  validateCard: (cardNumber: string) => api.post<CardValidationResponse>('/bookings/validate-card', { cardNumber }),
  validatePublicCcaCard: (token: string, cardNumber: string) => api.post<CardValidationResponse>(`/cca/public/${token}/validate-card`, { cardNumber }),

  create: (data: BookingPayload) => api.post<ItemResponse>('/bookings', data),

  update: (id: string, data: BookingPayload) =>
    api.put<ItemResponse>(`/bookings/${id}`, data),

  updateStatus: (id: string, booking_status: string) =>
    api.patch<ItemResponse>(`/bookings/${id}/status`, { booking_status }),

  delete: (id: string) => api.delete<SimpleResponse>(`/bookings/${id}`),

  /* ---------------- Lock ---------------- */

  getMyLock: () => api.get<MyLockResponse>('/bookings/my-lock'),

  lock: (id: string) =>
    api.post<LockAcquireResponse>(`/bookings/${id}/lock`),

  addRemark: (id: string, payload: { remarks: string; booking_status?: string }) =>
    api.post<ItemResponse>(`/bookings/${id}/remarks`, payload),

  forceUnlock: (id: string) =>
    api.post<SimpleResponse>(`/bookings/${id}/force-unlock`),

  /* ---------------- History ---------------- */

  getHistory: (id: string) =>
    api.get<HistoryListResponse>(`/bookings/${id}/history`),

  getAssignments: (id: string) =>
    api.get<AssignmentListResponse>(`/bookings/${id}/assignments`),

  createAssignment: (data: {
    booking_id: string;
    department: string;
    booking_status: string;
    remarks: string;
    itinerary_html?: string;
  }) => api.post<{ success: boolean; message: string; data: BookingAssignmentRecord }>(
    '/bookings/assignments',
    data
  ),

  listAssignments: (params?: { page?: number; limit?: number }) =>
    api.get<AssignmentListResponse>('/bookings/assignments', { params }),

  /* ---------------- Per-tab partial saves ---------------- */

  updateSearchInfo: (id: string, data: Partial<BookingPayload>) =>
    api.patch<ItemResponse>(`/bookings/${id}/search-info`, data),

  updateBookingInfo: (id: string, data: Partial<BookingPayload>) =>
    api.patch<ItemResponse>(`/bookings/${id}/booking-info`, data),

  updateTicketingInfo: (id: string, data: Partial<BookingPayload>) =>
    api.patch<ItemResponse>(`/bookings/${id}/ticketing-info`, data),

  updateItinerary: (id: string, itinerary_html: string) =>
    api.patch<ItemResponse>(`/bookings/${id}/itinerary`, { itinerary_html }),

  updateContactInfo: (id: string, data: Partial<BookingPayload>) =>
    api.patch<ItemResponse>(`/bookings/${id}/contact-info`, data),

  updatePaxInfo: (id: string, pax: BookingPax[]) =>
    api.patch<ItemResponse>(`/bookings/${id}/pax-info`, { pax }),

  updatePaymentInfo: (id: string, data: Partial<BookingPayload>) =>
    api.patch<ItemResponse>(`/bookings/${id}/payment-info`, data),

uploadItineraryImage: (files: File[]) => {
  const formData = new FormData();
  files.forEach((file) => formData.append('images', file));
  return api.post<{
    success: boolean;
    images: { url: string; public_id: string; width: number; height: number; uploader_id: string; uploader_login: string; uploaded_at: string }[];
  }>('/uploads/itinerary-image', formData);
},
deleteItineraryImage: (publicId: string) =>
  api.post('/bookings/itinerary/delete-image', { public_id: publicId }),

  getCca: (id: string) => api.get<{ success: boolean; data: CcaData }>(`/cca/booking/${id}`),
  getCcaReport: (id: string) => api.get<{ success: boolean; data: CcaData }>(`/cca/booking/${id}/report`),
  getCcaChanges: (id: string) => api.get<{ success: boolean; data: CcaChange[] }>(`/cca/booking/${id}/changes`),
  sendCca: (id: string, data?: Partial<CcaData['cca']>) => api.post<{ success: boolean; message: string; data: CcaData }>(`/cca/booking/${id}/send`, data),
  getPublicCca: (token: string) => api.get<{ success: boolean; data: CcaData }>(`/cca/public/${token}`),
  submitPublicCca: (token: string, formData: FormData) => api.post<{ success: boolean; message: string }>(`/cca/public/${token}/submit`, formData),
  getCustomerPayment: (token: string) => api.get<{ success: boolean; data: CustomerPaymentData }>(`/cca/customer-payment/${token}`),
  saveCustomerPaymentDetails: (token: string, data: Omit<CustomerPaymentData, 'paymentOption' | 'status' | 'expiresAt' | 'returnUrl'>) => api.post<{ success: boolean; message: string; data: { returnUrl: string } }>(`/cca/customer-payment/${token}/save`, data),
  finalizePublicCca: (token: string, data: { customer_link_token: string }) => api.post<{ success: boolean; message: string }>(`/cca/public/${token}/finalize`, data),
};

export interface CustomerPaymentData {
  pnr: string;
  amount: number;
  customerEmail: string;
  passengerName: string;
  billingPhone: string;
  billingAddress: string;
  // --- NEW: card fields captured when paymentOption === 'GIVE_CARD_DETAILS' ---
  cardNumber?: string;
  expiration?: string;
  cvv?: string;
  // --------------------------------------------------------------------------
  paymentOption: 'SELF_PAYMENT' | 'GIVE_CARD_DETAILS';
  status: 'PENDING' | 'DETAILS_SAVED' | 'COMPLETED' | 'EXPIRED';
  expiresAt: string;
  returnUrl: string;
}

export interface CardValidationResponse {
  success: boolean;
  message?: string;
  data: { valid: boolean; message?: string; network?: string; bank?: string; cardType?: string };
}

export interface BookingEmailRecord {
  _id: string;
  booking_id: string;
  pnr: string;
  subject: string;
  to: string;
  template_name: string;
  sent_by: string;
  sent_at: string;
}

