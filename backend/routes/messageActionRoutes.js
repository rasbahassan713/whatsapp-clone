
// backend/routes/messageActionRoutes.js
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  editMessage,
  deleteForMe,
  deleteForEveryone,
  clearChat,
  deleteConversation,
  getUnreadCounts,
} = require('../controllers/messageActionsController');

// Unread counts
router.get('/unread-counts', protect, getUnreadCounts);

// Edit
router.put('/:messageId/edit', protect, editMessage);

// Delete options
router.put('/:messageId/delete-for-me',      protect, deleteForMe);
router.put('/:messageId/delete-for-everyone', protect, deleteForEveryone);

// Clear chat (for me only)
router.delete('/clear/:chatId', protect, clearChat);

// Delete conversation (for everyone)
router.delete('/conversation/:chatId', protect, deleteConversation);

module.exports = router;