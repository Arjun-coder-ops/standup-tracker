const mongoose = require('mongoose');

const standupSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
    },
    // Stored as YYYY-MM-DD string to avoid timezone issues
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'],
    },
    did: {
      type: String,
      required: [true, 'Please describe what you did yesterday'],
      trim: true,
    },
    doing: {
      type: String,
      required: [true, 'Please describe what you are doing today'],
      trim: true,
    },
    blockers: [{ type: String, trim: true }],
    mood: {
      type: String,
      enum: ['great', 'good', 'okay', 'blocked', 'stressed'],
      default: 'good',
    },
    tasks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
  },
  { timestamps: true }
);

// Compound unique index: one standup per user per team per day
standupSchema.index({ user: 1, team: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Standup', standupSchema);
