import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  score: { type: Number, required: true },
  rank: Number,
  period: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'daily' },
  recordedAt: { type: Date, default: Date.now },
  day: { type: String, required: true }, // YYYY-MM-DD, keeps one snapshot per day
});
schema.index({ userId: 1, period: 1, day: 1 }, { unique: true });
schema.index({ userId: 1, recordedAt: -1 });

export const ScoreHistory = mongoose.model('ScoreHistory', schema);
