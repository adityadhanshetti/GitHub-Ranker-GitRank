import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  day: { type: String, required: true }, // YYYY-MM-DD (UTC)
  restored: { type: Boolean, default: false }, // true when a restore covered a missed day
});
schema.index({ userId: 1, day: 1 }, { unique: true });

export const CheckIn = mongoose.model('CheckIn', schema);
