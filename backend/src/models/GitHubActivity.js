import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  githubEventId: { type: String, required: true },
  eventType: {
    type: String, required: true,
    enum: ['commit', 'pr_opened', 'pr_merged', 'pr_review', 'issue_opened', 'issue_closed', 'repo_created', 'star_received', 'external_contribution'],
  },
  repository: { type: String, default: '' }, // owner/name
  description: { type: String, default: '' },
  url: String,
  pointsAwarded: { type: Number, default: 0 },
  activityDate: { type: Date, required: true },
  isExternal: { type: Boolean, default: false },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
});
// Dedup guarantee: one stored record per user per GitHub event id.
schema.index({ userId: 1, githubEventId: 1 }, { unique: true });
schema.index({ userId: 1, activityDate: -1 });
schema.index({ activityDate: -1, eventType: 1 }); // leaderboard windows and the public feed
schema.index({ eventType: 1, activityDate: -1, userId: 1 });

export const GitHubActivity = mongoose.model('GitHubActivity', schema);
