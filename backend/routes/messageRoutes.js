
// backend/routes/messageRoutes.js
const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const { protect } = require('../middleware/authMiddleware');
const {
  sendMessage,
  getMessages,
  markAsSeen,
} = require('../controllers/messageController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `file-${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB for videos
  fileFilter: (req, file, cb) => {
    // Allow images, videos, documents
    const allowed = [
      'image/', 'video/',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument',
      'text/plain',
      'application/zip',
    ];
    const isAllowed = allowed.some((type) =>
      file.mimetype.startsWith(type) || file.mimetype === type
    );
    if (isAllowed) {
      cb(null, true);
    } else {
      cb(new Error('File type not supported'), false);
    }
  },
});

router.post('/',              protect, upload.single('file'), sendMessage);
router.get('/:chatId',        protect, getMessages);
router.put('/seen/:chatId',   protect, markAsSeen);

module.exports = router;