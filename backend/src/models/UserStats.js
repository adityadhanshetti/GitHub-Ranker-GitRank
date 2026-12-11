import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  totalContributions: { type: Number, default: 0 },
  totalCommits: { type: Number, default: 0 },
  totalPullRequests: { type: Number, default: 0 },
  mergedPullRequests: { type: Number, default: 0 },
  externalMergedPullRequests: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
  totalIssues: { type: Number, default: 0 },
  closedIssues: { type: Number, default: 0 },
  totalRepositories: { type: Number, default: 0 },
  totalStars: { type: Number, default: 0 },
  followers: { type: Number, default: 0 },
  currentStreak: { type: Number, default: 0, index: -1 },
  longestStreak: { type: Number, default: 0 },
  consistency: { type: Number, default: 0, index: -1 }, // % of last 90 days with activity
  nightActivities: { type: Number, default: 0 },
  earlyBirdActivities: { type: Number, default: 0 },
  weekendActivities: { type: Number, default: 0 },
  activeDays: { type: Number, default: 0 },
  bestDay: { type: Number, default: 0 },
  externalRepoCount: { type: Number, default: 0 },
  languageCount: { type: Number, default: 0 },
  topRepoStars: { type: Number, default: 0 },
  weeklyPoints: { type: Number, default: 0 },
  monthlyPoints: { type: Number, default: 0 },
  previousWeekPoints: { type: Number, default: 0 },
  calendar: { type: [{ _id: false, date: String, count: Number }], default: [] },
  languageStats: { type: [{ _id: false, name: String, bytes: Number }], default: [] },
  breakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
  privateDataLimited: { type: Boolean, default: false },
  syncStatus: { type: String, enum: ['idle', 'syncing', 'error'], default: 'idle' },
  syncError: String,
  lastSyncedAt: Date,
});

export const UserStats = mongoose.model('UserStats', schema);
