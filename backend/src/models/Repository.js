import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  githubRepositoryId: { type: String, required: true },
  name: String,
  fullName: String,
  description: String,
  language: String,
  stars: { type: Number, default: 0 },
  forks: { type: Number, default: 0 },
  isPrivate: { type: Boolean, default: false },
  isFork: { type: Boolean, default: false },
  url: String,
  createdAtGithub: Date,
  updatedAt: Date,
});
schema.index({ userId: 1, githubRepositoryId: 1 }, { unique: true });
schema.index({ userId: 1, stars: -1 });

export const Repository = mongoose.model('Repository', schema);
