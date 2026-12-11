import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  achievementId: { type: mongoose.Schema.Types.ObjectId, ref: 'Achievement', required: true },
  unlockedAt: { type: Date, default: Date.now },
  seen: { type: Boolean, default: false },
});
schema.index({ userId: 1, achievementId: 1 }, { unique: true });
schema.index({ unlockedAt: -1 });

export const UserAchievement = mongoose.model('UserAchievement', schema);
