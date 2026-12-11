import mongoose, { Document, Schema } from 'mongoose';

export type CustomerLinkStatus = 'PENDING' | 'DETAILS_SAVED' | 'COMPLETED' | 'EXPIRED';
export type CustomerPaymentOption = 'SELF_PAYMENT' | 'GIVE_CARD_DETAILS';

export interface ICustomerLink extends Document {
  token: string;
  pnr: string;
  amount: number;
  customerEmail: string;
  passengerName: string;
  billingPhone: string;
  billingAddress: string;
  paymentOption: CustomerPaymentOption;
  createdBy: mongoose.Types.ObjectId;
  status: CustomerLinkStatus;
  recordId: mongoose.Types.ObjectId;
  emailSent: boolean;
  expiresAt: Date;
  returnUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerLinkSchema = new Schema<ICustomerLink>(
  {
    token: { type: String, required: true, unique: true, index: true, trim: true },
    pnr: { type: String, required: true, trim: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    passengerName: { type: String, default: '', trim: true },
    billingPhone: { type: String, default: '', trim: true },
    billingAddress: { type: String, default: '', trim: true },
    paymentOption: {
      type: String,
      enum: ['SELF_PAYMENT', 'GIVE_CARD_DETAILS'] as const,
      required: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['PENDING', 'DETAILS_SAVED', 'COMPLETED', 'EXPIRED'] as const,
      default: 'PENDING',
      index: true,
    },
    recordId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    emailSent: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: true },
    returnUrl: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: 'customerlinks', versionKey: false }
);

CustomerLinkSchema.index({ status: 1, createdAt: -1 });
CustomerLinkSchema.index({ expiresAt: 1, status: 1 });

export default mongoose.model<ICustomerLink>('CustomerLink', CustomerLinkSchema);