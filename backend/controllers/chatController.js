// backend/controllers/chatController.js
const Chat = require('../models/Chat');
const User = require('../models/User');

// ─── GET or CREATE a chat between two users ────────────────────────
// POST /api/chats
const accessChat = async (req, res) => {
  try {
    const { userId } = req.body; // The OTHER user's ID

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required.',
      });
    }

    // 1. Check if chat already exists between these two users
    let chat = await Chat.findOne({
      participants: { $all: [req.user._id, userId] },
    })
      .populate('participants', 'name email avatar about isOnline lastSeen')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'name avatar' },
      });

    // 2. If chat exists, return it
    if (chat) {
      return res.status(200).json({ success: true, chat });
    }

    // 3. If no chat, create a new one
    const newChat = await Chat.create({
      participants: [req.user._id, userId],
    });

    // 4. Return populated chat
    chat = await Chat.findById(newChat._id).populate(
      'participants',
      'name email avatar about isOnline lastSeen'
    );

    res.status(201).json({ success: true, chat });

  } catch (error) {
    console.error('accessChat error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ─── GET ALL CHATS for logged-in user ─────────────────────────────
// GET /api/chats
const getMyChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      participants: { $in: [req.user._id] },
    })
      .populate('participants', 'name email avatar about isOnline lastSeen')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'name avatar' },
      })
      .sort({ updatedAt: -1 }); // Most recent first

    res.status(200).json({ success: true, chats });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { accessChat, getMyChats };