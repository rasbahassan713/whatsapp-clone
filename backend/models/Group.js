// backend/models/Group.js
const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  name: {
    type:     String,
    required: true,
    trim:     true,
    maxlength: 50,
  },
  description: {
    type:    String,
    default: '',
    maxlength: 200,
  },
  avatar: {
    type:    String,
    default: '',
  },
  admin: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true,
  },
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref:  'User',
  }],
  lastMessage: {
    type:    mongoose.Schema.Types.ObjectId,
    ref:     'GroupMessage',
    default: null,
  },
  isDeleted: {
    type:    Boolean,
    default: false,
  },
}, { timestamps: true });

module.exports = mongoose.model('Group', groupSchema);