import mongoose, { Schema, Document } from 'mongoose';

export interface IMerchant extends Document {
  merchant_name: string;
  charge_percentage: number;
  merchant_status: 'Enabled' | 'Disabled';
  add_by?: string;
  add_date?: Date;
  update_by?: string;
  update_date?: Date;
  delete_by?: string;
  delete_date?: Date;
  delete_status?: boolean;
}

const MerchantSchema = new Schema<IMerchant>(
  {
    merchant_name: { type: String, required: [true, 'Merchant name is required'], trim: true },
    charge_percentage: { type: Number, required: [true, 'Charge percentage is required'], min: 0, max: 100 },
    merchant_status: { type: String, enum: ['Enabled', 'Disabled'], default: 'Enabled' },
    add_by: { type: String, ref: 'User' },
    add_date: { type: Date, default: Date.now },
    update_by: { type: String, ref: 'User' },
    update_date: { type: Date },
    delete_by: { type: String, ref: 'User' },
    delete_date: { type: Date },
    delete_status: { type: Boolean, default: false },
  },
  { timestamps: true, collection: 'tbl_merchant' },
);

MerchantSchema.index({ delete_status:  1 });
MerchantSchema.index({ merchant_name: 1, delete_status: 1 });

export const Merchant = mongoose.model<IMerchant>('Merchant', MerchantSchema);
