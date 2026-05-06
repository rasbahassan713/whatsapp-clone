
// backend/routes/authRoutes.js
const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');
const { protect } = require('../middleware/authMiddleware');
const {
  signup,
  login,
  logout,
  getMe,
  getAllUsers,
  updateProfile,
} = require('../controllers/authController');

// ── Make sure uploads dir exists ───────────────────────────────
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// ── Multer for avatar ──────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext    = path.extname(file.originalname);
    const unique = `avatar-${req.user?._id || Date.now()}-${Date.now()}${ext}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files allowed for avatar'), false);
    }
  },
});

// Public
router.post('/signup', signup);
router.post('/login',  login);

// Protected
router.post('/logout',  protect, logout);
router.get('/me',       protect, getMe);
router.get('/users',    protect, getAllUsers);
router.put('/profile',  protect, upload.single('avatar'), updateProfile);

module.exports = router;