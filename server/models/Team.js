const mongoose = require('mongoose');
const crypto = require('crypto');

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Team name is required'],
      trim: true,
      maxlength: [50, 'Team name cannot exceed 50 characters'],
    },
    description: { type: String, trim: true, maxlength: 200 },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['admin', 'member'], default: 'member' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    inviteCode: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(4).toString('hex').toUpperCase(),
    },
    slackWebhook: { type: String, default: '' },
    timezone: { type: String, default: 'Asia/Kolkata' },
  },
  { timestamps: true }
);

// Regenerate invite code
teamSchema.methods.regenerateInviteCode = function () {
  this.inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase();
  return this.save();
};

module.exports = mongoose.model('Team', teamSchema);
