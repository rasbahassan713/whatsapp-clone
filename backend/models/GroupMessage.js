// backend/models/GroupMessage.js
const mongoose = require('mongoose');

const groupMessageSchema = new mongoose.Schema({
  group: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Group',
    required: true,
  },
  sender: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true,
  },
  content: {
    type:    String,
    trim:    true,
    default: '',
  },
  messageType: {
    type:    String,
    enum:    ['text', 'image', 'video', 'file', 'location'],
    default: 'text',
  },
  fileUrl:  { type: String, default: '' },
  fileName: { type: String, default: '' },
  location: {
    lat:     { type: Number },
    lng:     { type: Number },
    address: { type: String, default: '' },
  },
  seenBy: [{
    user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    seenAt:   { type: Date, default: Date.now },
  }],
  deletedFor:         [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  deletedForEveryone: { type: Boolean, default: false },
  isEdited:           { type: Boolean, default: false },
  editedAt:           { type: Date,    default: null  },
  isStarred:          [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

groupMessageSchema.index({ group: 1, createdAt: 1 });

module.exports = mongoose.model('GroupMessage', groupMessageSchema);