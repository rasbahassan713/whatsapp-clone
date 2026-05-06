// backend/controllers/messageActionsController.js
const Message = require('../models/Message');
const Chat    = require('../models/Chat');

const EDIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

// ════════════════════════════════════════════════════════════
// EDIT MESSAGE — PUT /api/message-actions/:id/edit
// ════════════════════════════════════════════════════════════
const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content }   = req.body;
    const userId        = req.user._id;

    if (!content?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Content cannot be empty.',
      });
    }

    const message = await Message.findById(messageId)
      .populate('sender', '_id name avatar');

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found.',
      });
    }

    if (message.sender._id.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own messages.',
      });
    }

    if (message.messageType !== 'text') {
      return res.status(400).json({
        success: false,
        message: 'Only text messages can be edited.',
      });
    }

    const elapsed = Date.now() - new Date(message.createdAt).getTime();
    if (elapsed > EDIT_WINDOW_MS) {
      return res.status(403).json({
        success: false,
        message: 'Edit window has expired (5 minutes).',
        expired: true,
      });
    }

    // Save original on first edit
    if (!message.isEdited) {
      message.originalContent = message.content;
    }

    message.content  = content.trim();
    message.isEdited = true;
    message.editedAt = new Date();
    await message.save();
    await message.populate('sender', 'name avatar');

    res.status(200).json({ success: true, message });
  } catch (err) {
    console.error('editMessage error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ════════════════════════════════════════════════════════════
// DELETE FOR ME — PUT /api/message-actions/:id/delete-for-me
// ════════════════════════════════════════════════════════════
const deleteForMe = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId        = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found.',
      });
    }

    if (!message.deletedFor.map(String).includes(userId.toString())) {
      message.deletedFor.push(userId);
      await message.save();
    }

    res.status(200).json({
      success:   true,
      message:   'Message deleted for you.',
      messageId: message._id,
    });
  } catch (err) {
    console.error('deleteForMe error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ════════════════════════════════════════════════════════════
// DELETE FOR EVERYONE — PUT /api/message-actions/:id/delete-for-everyone
// ════════════════════════════════════════════════════════════
const deleteForEveryone = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId        = req.user._id;

    const message = await Message.findById(messageId)
      .populate('sender', '_id');

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found.',
      });
    }

    if (message.sender._id.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own messages for everyone.',
      });
    }

    message.deletedForEveryone = true;
    message.content            = '';
    message.fileUrl            = '';
    await message.save();

    res.status(200).json({
      success:   true,
      message:   'Message deleted for everyone.',
      messageId: message._id,
      chatId:    message.chat,
    });
  } catch (err) {
    console.error('deleteForEveryone error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ════════════════════════════════════════════════════════════
// CLEAR CHAT — DELETE /api/message-actions/clear/:chatId
// Deletes all messages in a chat for ONE user
// ════════════════════════════════════════════════════════════
const clearChat = async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId     = req.user._id;

    // Mark ALL messages in this chat as deleted for this user
    await Message.updateMany(
      { chat: chatId },
      { $addToSet: { deletedFor: userId } }
    );

    res.status(200).json({
      success: true,
      message: 'Chat cleared for you.',
      chatId,
    });
  } catch (err) {
    console.error('clearChat error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ════════════════════════════════════════════════════════════
// DELETE CONVERSATION — DELETE /api/message-actions/conversation/:chatId
// Deletes entire chat for BOTH users
// ════════════════════════════════════════════════════════════
const deleteConversation = async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId     = req.user._id;

    // Verify user is part of this chat
    const chat = await Chat.findOne({
      _id:          chatId,
      participants: { $in: [userId] },
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found.',
      });
    }

    // Delete all messages
    await Message.deleteMany({ chat: chatId });

    // Delete the chat itself
    await Chat.findByIdAndDelete(chatId);

    res.status(200).json({
      success: true,
      message: 'Conversation deleted.',
      chatId,
    });
  } catch (err) {
    console.error('deleteConversation error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ════════════════════════════════════════════════════════════
// GET UNREAD COUNTS — GET /api/message-actions/unread-counts
// ════════════════════════════════════════════════════════════
const getUnreadCounts = async (req, res) => {
  try {
    const userId = req.user._id;

    const chats = await Chat.find({
      participants: { $in: [userId] },
    }).select('_id');

    const chatIds = chats.map((c) => c._id);

    const unreadData = await Message.aggregate([
      {
        $match: {
          chat:               { $in: chatIds },
          sender:             { $ne: userId },
          deletedForEveryone: false,
          deletedFor:         { $nin: [userId] },
          seenBy:             { $nin: [userId] },
        },
      },
      {
        $group: {
          _id:   '$chat',
          count: { $sum: 1 },
        },
      },
    ]);

    const counts = {};
    unreadData.forEach((item) => {
      counts[item._id.toString()] = item.count;
    });

    res.status(200).json({
      success: true,
      counts,
      total: unreadData.reduce((sum, item) => sum + item.count, 0),
    });
  } catch (err) {
    console.error('getUnreadCounts error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  editMessage,
  deleteForMe,
  deleteForEveryone,
  clearChat,
  deleteConversation,
  getUnreadCounts,
};