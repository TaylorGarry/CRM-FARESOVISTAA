import { Schema, Document, Types } from 'mongoose';
import cardDetailsConnection from '../../config/cardDetailsDb';

export type CardDetailsLinkStatus =
  | 'PENDING'
  | 'DETAILS_SAVED'
  | 'COMPLETED'
  | 'EXPIRED';
export type CustomerPaymentOption = 'SELF_PAYMENT' | 'GIVE_CARD_DETAILS';

export interface ICardDetailsLink extends Document {
  token: string;
  pnr: string;
  amount: number;
  customerEmail: string;
  paymentOption: CustomerPaymentOption;
  createdBy: Types.ObjectId;
  status: CardDetailsLinkStatus;
  recordId: Types.ObjectId; // → CardDetailsRecord._id
  emailSent: boolean;
  expiresAt: Date;
  returnUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const CardDetailsLinkSchema = new Schema<ICardDetailsLink>(
  {
    token: { type: String, required: true, unique: true, index: true, trim: true },
    pnr: { type: String, required: true, trim: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    customerEmail: { type: String, required: true, lowercase: true, trim: true },
    paymentOption: {
      type: String,
      enum: ['SELF_PAYMENT', 'GIVE_CARD_DETAILS'],
      required: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['PENDING', 'DETAILS_SAVED', 'COMPLETED', 'EXPIRED'],
      default: 'PENDING',
      index: true,
    },
    recordId: {
      type: Schema.Types.ObjectId,
      ref: 'CardDetailsRecord',
      required: true,
      index: true,
    },
    emailSent: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: true },
    returnUrl: { type: String, required: true, trim: true },
  },
  { timestamps: true, collection: 'customerlinks', versionKey: false }
);

CardDetailsLinkSchema.index({ status: 1, createdAt: -1 });
CardDetailsLinkSchema.index({ expiresAt: 1, status: 1 });

export default cardDetailsConnection.model<ICardDetailsLink>(
  'CardDetailsCustomerLink',
  CardDetailsLinkSchema
);