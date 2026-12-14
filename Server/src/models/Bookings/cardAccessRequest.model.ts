import mongoose, { Schema, Document } from 'mongoose';

export interface ICardAccessRequest extends Document {
  booking_id: string; pnr: string; request_by: string; request_by_login: string; request_by_name: string;
  department: string; supervisor_id: string; supervisor_name: string; reason: string; otp: string;
  target_user_id: string; target_user_login: string; target_user_name: string;
  status: 'Pending' | 'Approved' | 'Expired' | 'Revoked'; requested_at: Date; verified_at?: Date; access_expires_at?: Date; revoked_at?: Date; revoked_by?: string;
}

const CardAccessRequestSchema = new Schema<ICardAccessRequest>({
  booking_id: { type: String, required: true, index: true }, pnr: { type: String, required: true },
  request_by: { type: String, required: true, index: true }, request_by_login: { type: String, required: true }, request_by_name: { type: String, required: true },
  department: { type: String, required: true }, supervisor_id: { type: String, required: true }, supervisor_name: { type: String, required: true },
  target_user_id: { type: String, required: true, index: true }, target_user_login: { type: String, required: true }, target_user_name: { type: String, required: true },
  reason: { type: String, required: true }, otp: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Expired', 'Revoked'], default: 'Pending', index: true },
  requested_at: { type: Date, default: Date.now }, verified_at: Date, access_expires_at: Date, revoked_at: Date, revoked_by: String,
}, { versionKey: false, collection: 'card_access_requests' });

export default mongoose.model<ICardAccessRequest>('CardAccessRequest', CardAccessRequestSchema);
