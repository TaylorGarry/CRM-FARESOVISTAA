import cardDetailsConnection from '../../config/cardDetailsDb';
import { Schema, Document, Types } from 'mongoose';

export type CardDetailsRecordStatus =
  | 'Pending Customer Details'
  | 'Details Saved'
  | 'Completed';

export interface ICardDetailsRecord extends Document {
    bookingId?: Types.ObjectId;
  pnr: string;
  amount: number;
  customerEmail: string;
  passengerName: string;
  cardNumber: string;
  expiration: string;
  billingAddress: string;
  billingPhone: string;
  cvv: string;
  status: CardDetailsRecordStatus;
  createdAt: Date;
  updatedAt: Date;
}

const CardDetailsRecordSchema = new Schema<ICardDetailsRecord>(
  {
    pnr: { type: String, required: true, trim: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    customerEmail: { type: String, trim: true, lowercase: true, default: '' },
    passengerName: { type: String, trim: true, default: '' },
    cardNumber: { type: String, trim: true, default: '' },
    expiration: { type: String, trim: true, default: '' },
    billingAddress: { type: String, trim: true, default: '' },
    billingPhone: { type: String, trim: true, default: '' },
    cvv: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Pending Customer Details', 'Details Saved', 'Completed'],
      default: 'Pending Customer Details',
      index: true,
    },
    bookingId: { type: Schema.Types.ObjectId, default: null, index: true },
  },
  { timestamps: true, collection: 'records', versionKey: false }
);

export default cardDetailsConnection.model<ICardDetailsRecord>(
  'CardDetailsRecord',
  CardDetailsRecordSchema
);