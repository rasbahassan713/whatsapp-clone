
// backend/controllers/messageController.js
const Message = require('../models/Message');
const Chat    = require('../models/Chat');

// ── SEND MESSAGE ──────────────────────────────────────────────
const sendMessage = async (req, res) => {
  try {
    console.log('📨 sendMessage hit');
    console.log('Body:', req.body);
    console.log('File:', req.file ? req.file.filename : 'none');

    const { chatId, content } = req.body;

    if (!chatId) {
      return res.status(400).json({
        success: false,
        message: 'chatId is required.',
      });
    }

    if (!content && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Message content or file is required.',
      });
    }

    const messageData = {
      chat:        chatId,
      sender:      req.user._id,
      content:     content || '',
      messageType: 'text',
    };

    if (req.file) {
      messageData.fileUrl  = `/uploads/${req.file.filename}`;
      messageData.fileName = req.file.originalname;

      if (req.file.mimetype.startsWith('image/')) {
        messageData.messageType = 'image';
      } else if (req.file.mimetype.startsWith('video/')) {
        messageData.messageType = 'video';
      } else {
        messageData.messageType = 'file';
      }

      console.log('✅ File saved:', messageData.fileUrl);
    }

    let message = await Message.create(messageData);

    message = await Message.findById(message._id)
      .populate('sender', 'name avatar');

    await Chat.findByIdAndUpdate(chatId, {
      lastMessage: message._id,
      updatedAt:   new Date(),
    });

    console.log('✅ Message created:', message._id);
    res.status(201).json({ success: true, message });

  } catch (err) {
    console.error('❌ sendMessage error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET MESSAGES ──────────────────────────────────────────────
const getMessages = async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId     = req.user._id;
    const { page = 1, limit = 50 } = req.query;

    const messages = await Message.find({
      chat:       chatId,
      deletedFor: { $nin: [userId] },
    })
      .populate('sender', 'name avatar')
      .sort({ createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.status(200).json({ success: true, messages });

  } catch (err) {
    console.error('❌ getMessages error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── MARK SEEN ─────────────────────────────────────────────────
const markAsSeen = async (req, res) => {
  try {
    const { chatId } = req.params;
    const userId     = req.user._id;

    await Message.updateMany(
      {
        chat:   chatId,
        sender: { $ne: userId },
        seenBy: { $nin: [userId] },
      },
      {
        $set:      { status: 'seen' },
        $addToSet: { seenBy: userId },
      }
    );

    res.status(200).json({ success: true, message: 'Messages marked as seen.' });

  } catch (err) {
    console.error('❌ markAsSeen error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { sendMessage, getMessages, markAsSeen };