import mongoose, { Schema, Document } from 'mongoose';

export interface IBookingEmail extends Document {
  booking_id: string;
  pnr: string;
  subject: string;
  to: string;
  template_name: string;
  sent_by: string;
  sent_at: Date;
}

const BookingEmailSchema = new Schema<IBookingEmail>({
  booking_id: { type: String, required: true, index: true },
  pnr: { type: String, default: '' },
  subject: { type: String, required: true },
  to: { type: String, required: true },
  template_name: { type: String, default: '' },
  sent_by: { type: String, default: '' },
  sent_at: { type: Date, default: Date.now },
}, { collection: 'Booking_email_history' });

BookingEmailSchema.index({ sent_at: -1 });
export default mongoose.model<IBookingEmail>('BookingEmail', BookingEmailSchema);
