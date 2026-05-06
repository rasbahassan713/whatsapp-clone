// backend/models/Status.js
const mongoose = require('mongoose');

const statusSchema = new mongoose.Schema({
  user: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true,
  },
  content: {
    type:    String,
    default: '',
    maxlength: 700,
  },
  mediaUrl:  { type: String, default: '' },
  mediaType: {
    type:    String,
    enum:    ['text', 'image', 'video'],
    default: 'text',
  },
  backgroundColor: {
    type:    String,
    default: '#111b21',
  },
  viewers: [{
    user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    viewedAt: { type: Date, default: Date.now },
  }],
  // Auto expire after 24 hours
  expiresAt: {
    type:    Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
  },
}, { timestamps: true });

// MongoDB TTL — auto delete after 24h
statusSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Status', statusSchema);