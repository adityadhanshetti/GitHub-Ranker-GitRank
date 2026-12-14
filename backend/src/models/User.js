import mongoose from 'mongoose';
import { normalizeCountry, normalizeInterests, normalizeLanguages } from '../utils/normalize.js';

const userSchema = new mongoose.Schema({
  clerkId: { type: String, required: true, unique: true },
  githubId: { type: String, index: true },
  githubUsername: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, trim: true, maxlength: 80 },
  email: { type: String, trim: true, select: false },
  avatar: String,
  bio: { type: String, maxlength: 280, default: '' },
  location: { type: String, maxlength: 80, default: '' },
  country: { type: String, maxlength: 60, default: '', index: true },
  portfolio: { type: String, maxlength: 200, default: '' },
  languages: { type: [String], default: [], index: true },
  interests: { type: [String], default: [] },
  profileTheme: { type: String, default: 'amber' },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  onboarded: { type: Boolean, default: false },
  isPublic: { type: Boolean, default: true },
  preferences: {
    notifications: { type: Boolean, default: true },
    theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
  },
  totalScore: { type: Number, default: 0, index: -1 },
  currentRank: { type: Number, default: 0, index: true },
  rankSnapshot: { type: Number, default: 0 }, // rank at last daily snapshot, used for movement
  isDemo: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
// Keep free-text fields canonical on every save, so equal values are stored identically.
userSchema.pre('validate', function normalizeFields() {
  if (this.isModified('country')) this.country = normalizeCountry(this.country);
  if (this.isModified('languages')) this.languages = normalizeLanguages(this.languages);
  if (this.isModified('interests')) this.interests = normalizeInterests(this.interests);
});
userSchema.index({ name: 'text', githubUsername: 'text' });

export const User = mongoose.model('User', userSchema);
