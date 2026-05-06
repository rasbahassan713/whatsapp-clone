// backend/controllers/starController.js
const Message = require('../models/Message');

// ── Star a message ────────────────────────────────────────────
const starMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId        = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const alreadyStarred = message.starredBy
      .map(String)
      .includes(userId.toString());

    if (alreadyStarred) {
      // Unstar
      message.starredBy = message.starredBy.filter(
        (id) => id.toString() !== userId.toString()
      );
    } else {
      // Star
      message.starredBy.push(userId);
    }

    await message.save();

    res.status(200).json({
      success:   true,
      isStarred: !alreadyStarred,
      messageId,
    });
  } catch (err) {
    console.error('starMessage error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Get all starred messages ──────────────────────────────────
const getStarredMessages = async (req, res) => {
  try {
    const userId = req.user._id;

    const messages = await Message.find({
      starredBy:          { $in: [userId] },
      deletedForEveryone: false,
      deletedFor:         { $nin: [userId] },
    })
      .populate('sender', 'name avatar')
      .populate('chat',   'participants')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { starMessage, getStarredMessages };