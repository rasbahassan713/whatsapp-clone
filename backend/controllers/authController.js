// backend/controllers/authController.js
const jwt      = require('jsonwebtoken');
const mongoose = require('mongoose');
const User     = require('../models/User');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const sendTokenResponse = (user, statusCode, res) => {
  const token = generateToken(user._id);
  res.status(statusCode).json({
    success: true,
    token,
    user: {
      _id:      user._id,
      name:     user.name,
      email:    user.email,
      avatar:   user.avatar,
      about:    user.about,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
      createdAt: user.createdAt,
    },
  });
};

// ── SIGNUP ────────────────────────────────────────────────────
const signup = async (req, res) => {
  try {
    console.log('\n=== SIGNUP HIT ===');
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Server config error: JWT_SECRET missing.',
      });
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name:     name.trim(),
      email:    email.toLowerCase().trim(),
      password,
    });

    console.log('✅ User created:', user._id);
    sendTokenResponse(user, 201, res);

  } catch (err) {
    console.error('❌ Signup error:', err.message);
    if (err.name === 'ValidationError') {
      const msg = Object.values(err.errors).map((e) => e.message).join(', ');
      return res.status(400).json({ success: false, message: msg });
    }
    if (err.code === 11000) {
      return res.status(400).json({ success: false, message: 'Email already exists.' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── LOGIN ─────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    console.log('\n=== LOGIN HIT ===');
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    user.isOnline = true;
    await user.save({ validateBeforeSave: false });

    console.log('✅ Login success:', user._id);
    sendTokenResponse(user, 200, res);

  } catch (err) {
    console.error('❌ Login error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── LOGOUT ────────────────────────────────────────────────────
const logout = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      isOnline: false,
      lastSeen: new Date(),
    });
    res.status(200).json({ success: true, message: 'Logged out.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET ME ────────────────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.status(200).json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET ALL USERS ─────────────────────────────────────────────
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('name email avatar about isOnline lastSeen')
      .sort({ isOnline: -1, name: 1 });
    res.status(200).json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── UPDATE PROFILE ────────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    console.log('📝 updateProfile hit');
    console.log('Body:', req.body);
    console.log('File:', req.file ? req.file.filename : 'none');

    const { name, about } = req.body;
    const updates = {};

    if (name && name.trim())     updates.name  = name.trim();
    if (about !== undefined)     updates.about = about;

    // New avatar file uploaded
    if (req.file) {
      updates.avatar = `/uploads/${req.file.filename}`;
      console.log('✅ Avatar path saved:', updates.avatar);
    }

    // Avatar explicitly removed
    if (req.body.avatar === '') {
      updates.avatar = '';
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    console.log('✅ Profile updated:', user._id);
    res.status(200).json({ success: true, user });

  } catch (err) {
    console.error('❌ updateProfile error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  signup,
  login,
  logout,
  getMe,
  getAllUsers,
  updateProfile,
};