// backend/controllers/statusController.js
const Status = require('../models/Status');

// ── CREATE STATUS ─────────────────────────────────────────────
const createStatus = async (req, res) => {
  try {
    const { content, backgroundColor, mediaType } = req.body;

    const statusData = {
      user:            req.user._id,
      content:         content || '',
      backgroundColor: backgroundColor || '#111b21',
      mediaType:       mediaType || 'text',
    };

    if (req.file) {
      statusData.mediaUrl  = `/uploads/${req.file.filename}`;
      statusData.mediaType = req.file.mimetype.startsWith('image/')
        ? 'image'
        : req.file.mimetype.startsWith('video/')
          ? 'video'
          : 'text';
    }

    const status = await Status.create(statusData);
    await status.populate('user', 'name avatar');

    res.status(201).json({ success: true, status });
  } catch (err) {
    console.error('createStatus:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET ALL STATUSES ──────────────────────────────────────────
const getStatuses = async (req, res) => {
  try {
    const statuses = await Status.find({
      expiresAt: { $gt: new Date() },
    })
      .populate('user', 'name avatar email')
      .sort({ createdAt: -1 });

    // Group by user
    const grouped = {};
    statuses.forEach((s) => {
      const uid = s.user._id.toString();
      if (!grouped[uid]) {
        grouped[uid] = { user: s.user, statuses: [] };
      }
      grouped[uid].statuses.push(s);
    });

    res.status(200).json({
      success:  true,
      statuses: Object.values(grouped),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET MY STATUSES ───────────────────────────────────────────
const getMyStatuses = async (req, res) => {
  try {
    const statuses = await Status.find({
      user:      req.user._id,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    res.status(200).json({ success: true, statuses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── VIEW STATUS ───────────────────────────────────────────────
const viewStatus = async (req, res) => {
  try {
    const status = await Status.findById(req.params.statusId);
    if (!status) {
      return res.status(404).json({ success: false, message: 'Status not found.' });
    }

    const already = status.viewers.some(
      (v) => v.user.toString() === req.user._id.toString()
    );

    if (!already) {
      status.viewers.push({ user: req.user._id, viewedAt: new Date() });
      await status.save();
    }

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── DELETE STATUS ─────────────────────────────────────────────
const deleteStatus = async (req, res) => {
  try {
    const status = await Status.findById(req.params.statusId);
    if (!status) {
      return res.status(404).json({ success: false, message: 'Status not found.' });
    }
    if (status.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not your status.' });
    }

    await Status.findByIdAndDelete(req.params.statusId);
    res.status(200).json({ success: true, message: 'Status deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  createStatus,
  getStatuses,
  getMyStatuses,
  viewStatus,
  deleteStatus,
};