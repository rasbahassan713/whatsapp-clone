
// // backend/models/Message.js
// const mongoose = require('mongoose');

// const messageSchema = new mongoose.Schema(
//   {
//     chat: {
//       type:     mongoose.Schema.Types.ObjectId,
//       ref:      'Chat',
//       required: true,
//     },
//     sender: {
//       type:     mongoose.Schema.Types.ObjectId,
//       ref:      'User',
//       required: true,
//     },
//     content: {
//       type:    String,
//       trim:    true,
//       default: '',
//     },
//     messageType: {
//       type:    String,
//       enum:    ['text', 'image', 'video', 'file', 'location'],
//       default: 'text',
//     },
//     fileUrl:  { type: String, default: '' },
//     fileName: { type: String, default: '' },

//     // Location
//     location: {
//       lat:     { type: Number },
//       lng:     { type: Number },
//       address: { type: String, default: '' },
//     },

//     // Status
//     status: {
//       type:    String,
//       enum:    ['sent', 'delivered', 'seen'],
//       default: 'sent',
//     },
//     seenBy: [{
//       type: mongoose.Schema.Types.ObjectId,
//       ref:  'User',
//     }],

//     // Edit
//     isEdited:        { type: Boolean, default: false },
//     editedAt:        { type: Date,    default: null  },
//     originalContent: { type: String,  default: ''   },

//     // Delete
//     deletedFor:         [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
//     deletedForEveryone: { type: Boolean, default: false },
//   },
//   { timestamps: true }
// );

// messageSchema.index({ chat: 1, createdAt: 1 });
// module.exports = mongoose.model('Message', messageSchema);













// backend/models/Message.js
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  chat: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Chat',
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
  status: {
    type:    String,
    enum:    ['sent', 'delivered', 'seen'],
    default: 'sent',
  },
  seenBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref:  'User',
  }],
  // Edit
  isEdited:        { type: Boolean, default: false },
  editedAt:        { type: Date,    default: null  },
  originalContent: { type: String,  default: ''   },
  // Delete
  deletedFor:         [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  deletedForEveryone: { type: Boolean, default: false },
  // Star
  starredBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref:  'User',
  }],
}, { timestamps: true });

messageSchema.index({ chat: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);