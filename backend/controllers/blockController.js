// backend/controllers/blockController.js
const Block = require('../models/Block');
const User  = require('../models/User');

// ── Block user ────────────────────────────────────────────────
const blockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const blockerId  = req.user._id;

    if (userId === blockerId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot block yourself.',
      });
    }

    const exists = await Block.findOne({
      blocker: blockerId,
      blocked: userId,
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'User already blocked.',
      });
    }

    await Block.create({ blocker: blockerId, blocked: userId });

    res.status(200).json({
      success: true,
      message: 'User blocked.',
      blockedId: userId,
    });
  } catch (err) {
    console.error('blockUser error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Unblock user ──────────────────────────────────────────────
const unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const blockerId  = req.user._id;

    await Block.findOneAndDelete({ blocker: blockerId, blocked: userId });

    res.status(200).json({
      success:   true,
      message:   'User unblocked.',
      unblockedId: userId,
    });
  } catch (err) {
    console.error('unblockUser error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Get my blocked list ───────────────────────────────────────
const getBlockedList = async (req, res) => {
  try {
    const blocks = await Block.find({ blocker: req.user._id })
      .populate('blocked', 'name email avatar about isOnline lastSeen');

    res.status(200).json({
      success: true,
      blocked: blocks.map((b) => b.blocked),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Check if blocked ──────────────────────────────────────────
const checkBlocked = async (req, res) => {
  try {
    const { userId } = req.params;
    const myId       = req.user._id;

    const iBlockedThem = await Block.findOne({
      blocker: myId,
      blocked: userId,
    });

    const theyBlockedMe = await Block.findOne({
      blocker: userId,
      blocked: myId,
    });

    res.status(200).json({
      success:        true,
      iBlockedThem:   !!iBlockedThem,
      theyBlockedMe:  !!theyBlockedMe,
      isBlocked:      !!(iBlockedThem || theyBlockedMe),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { blockUser, unblockUser, getBlockedList, checkBlocked };