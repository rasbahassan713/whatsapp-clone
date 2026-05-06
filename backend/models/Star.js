// backend/models/Star.js
const mongoose = require('mongoose');

const starSchema = new mongoose.Schema({
  user: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true,
  },
  message: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Message',
    required: true,
  },
  chat: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Chat',
    required: true,
  },
}, { timestamps: true });

starSchema.index({ user: 1, message: 1 }, { unique: true });

module.exports = mongoose.model('Star', starSchema);