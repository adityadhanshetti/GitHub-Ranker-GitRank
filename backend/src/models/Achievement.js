import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: String,
  icon: String, // lucide icon name
  category: { type: String, enum: ['activity', 'streak', 'open-source', 'review', 'community', 'craft', 'rhythm', 'ranking', 'milestone'], default: 'activity' },
  criteria: { metric: String, threshold: Number },
  points: { type: Number, default: 0 }, // XP
  order: { type: Number, default: 0 },
});

export const Achievement = mongoose.model('Achievement', schema);
