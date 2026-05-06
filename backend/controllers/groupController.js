// backend/controllers/groupController.js
const Group        = require('../models/Group');
const GroupMessage = require('../models/GroupMessage');
const path         = require('path');
const fs           = require('fs');

// ── CREATE GROUP ──────────────────────────────────────────────
const createGroup = async (req, res) => {
  try {
    const { name, description } = req.body;
    const members = req.body.members
      ? Array.isArray(req.body.members)
        ? req.body.members
        : [req.body.members]
      : [];

    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: 'Group name required.' });
    }

    const allMembers = [...new Set([
      req.user._id.toString(),
      ...members,
    ])];

    const groupData = {
      name:        name.trim(),
      description: description || '',
      admin:       req.user._id,
      members:     allMembers,
    };

    if (req.file) {
      groupData.avatar = `/uploads/${req.file.filename}`;
    }

    const group = await Group.create(groupData);
    const populated = await Group.findById(group._id)
      .populate('members', 'name email avatar isOnline lastSeen')
      .populate('admin',   'name email avatar');

    res.status(201).json({ success: true, group: populated });
  } catch (err) {
    console.error('createGroup:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET MY GROUPS ─────────────────────────────────────────────
const getMyGroups = async (req, res) => {
  try {
    const groups = await Group.find({
      members:   { $in: [req.user._id] },
      isDeleted: false,
    })
      .populate('members', 'name email avatar isOnline lastSeen')
      .populate('admin',   'name email avatar')
      .populate({
        path:     'lastMessage',
        populate: { path: 'sender', select: 'name avatar' },
      })
      .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, groups });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET GROUP BY ID ───────────────────────────────────────────
const getGroupById = async (req, res) => {
  try {
    const group = await Group.findOne({
      _id:       req.params.groupId,
      isDeleted: false,
    })
      .populate('members', 'name email avatar isOnline lastSeen about')
      .populate('admin',   'name email avatar');

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }

    res.status(200).json({ success: true, group });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── UPDATE GROUP ──────────────────────────────────────────────
const updateGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }
    if (group.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only admin can update group.' });
    }

    const updates = {};
    if (req.body.name)                      updates.name        = req.body.name.trim();
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.file)                           updates.avatar      = `/uploads/${req.file.filename}`;

    const updated = await Group.findByIdAndUpdate(
      req.params.groupId, updates, { new: true }
    )
      .populate('members', 'name email avatar isOnline lastSeen')
      .populate('admin',   'name email avatar');

    res.status(200).json({ success: true, group: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── DELETE GROUP ──────────────────────────────────────────────
const deleteGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found.' });
    }
    if (group.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only admin can delete group.' });
    }

    group.isDeleted = true;
    await group.save();

    // Delete all group messages
    await GroupMessage.deleteMany({ group: req.params.groupId });

    res.status(200).json({ success: true, message: 'Group deleted.', groupId: req.params.groupId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── ADD MEMBER ────────────────────────────────────────────────
const addMember = async (req, res) => {
  try {
    const { userId } = req.body;
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (group.admin.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only admin can add members.' });
    }
    if (!group.members.map(String).includes(userId)) {
      group.members.push(userId);
      await group.save();
    }
    const updated = await Group.findById(req.params.groupId)
      .populate('members', 'name email avatar isOnline lastSeen')
      .populate('admin',   'name email avatar');
    res.status(200).json({ success: true, group: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── REMOVE MEMBER ─────────────────────────────────────────────
const removeMember = async (req, res) => {
  try {
    const { userId }  = req.params;
    const group       = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });

    const isAdmin = group.admin.toString() === req.user._id.toString();
    const isSelf  = userId === req.user._id.toString();
    if (!isAdmin && !isSelf) {
      return res.status(403).json({ success: false, message: 'Not allowed.' });
    }

    group.members = group.members.filter((m) => m.toString() !== userId);
    await group.save();
    res.status(200).json({ success: true, message: 'Member removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── SEND GROUP MESSAGE ────────────────────────────────────────
const sendGroupMessage = async (req, res) => {
  try {
    const { groupId }                     = req.params;
    const { content, messageType = 'text', lat, lng, address } = req.body;

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: 'Group not found.' });
    if (!group.members.map(String).includes(req.user._id.toString())) {
      return res.status(403).json({ success: false, message: 'Not a member.' });
    }

    const msgData = {
      group:       groupId,
      sender:      req.user._id,
      content:     content || '',
      messageType,
    };

    if (req.file) {
      msgData.fileUrl     = `/uploads/${req.file.filename}`;
      msgData.fileName    = req.file.originalname;
      msgData.messageType = req.file.mimetype.startsWith('image/')
        ? 'image'
        : req.file.mimetype.startsWith('video/')
          ? 'video'
          : 'file';
    }

    if (messageType === 'location' && lat && lng) {
      msgData.location = {
        lat:     parseFloat(lat),
        lng:     parseFloat(lng),
        address: address || '',
      };
    }

    let message = await GroupMessage.create(msgData);
    message = await GroupMessage.findById(message._id)
      .populate('sender', 'name avatar');

    await Group.findByIdAndUpdate(groupId, {
      lastMessage: message._id,
      updatedAt:   new Date(),
    });

    res.status(201).json({ success: true, message });
  } catch (err) {
    console.error('sendGroupMessage:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET GROUP MESSAGES ────────────────────────────────────────
const getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId      = req.user._id;

    const messages = await GroupMessage.find({
      group:      groupId,
      deletedFor: { $nin: [userId] },
    })
      .populate('sender', 'name avatar')
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── MARK GROUP MESSAGES SEEN ──────────────────────────────────
const markGroupSeen = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId      = req.user._id;

    await GroupMessage.updateMany(
      {
        group:  groupId,
        sender: { $ne: userId },
        'seenBy.user': { $ne: userId },
      },
      { $addToSet: { seenBy: { user: userId, seenAt: new Date() } } }
    );

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── CLEAR GROUP CHAT ──────────────────────────────────────────
const clearGroupChat = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId      = req.user._id;

    await GroupMessage.updateMany(
      { group: groupId },
      { $addToSet: { deletedFor: userId } }
    );

    res.status(200).json({ success: true, message: 'Group chat cleared for you.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  createGroup,
  getMyGroups,
  getGroupById,
  updateGroup,
  deleteGroup,
  addMember,
  removeMember,
  sendGroupMessage,
  getGroupMessages,
  markGroupSeen,
  clearGroupChat,
};