// backend/models/Chat.js
const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema(
  {
    // The two users in this conversation
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],

    // Last message (shown in sidebar preview)
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },

    // Unread count per user: { "userId": count }
    unreadCount: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// ─── Index for fast lookup by participants ─────────────────────────
chatSchema.index({ participants: 1 });

module.exports = mongoose.model('Chat', chatSchema);