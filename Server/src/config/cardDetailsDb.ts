import mongoose from 'mongoose';

const CARD_DETAILS_URI = process.env.MONGO_URI_CardDetails;

if (!CARD_DETAILS_URI) {
  throw new Error('MONGO_URI_CardDetails is not defined in .env');
}

// Independent connection — does NOT touch the default mongoose (CRM) connection.
export const cardDetailsConnection = mongoose.createConnection(CARD_DETAILS_URI);

cardDetailsConnection.on('connected', () => {
  console.log('CardDetails MongoDB connected successfully');
});

cardDetailsConnection.on('error', (err) => {
  console.error('CardDetails MongoDB connection failed:', err);
});

export default cardDetailsConnection;