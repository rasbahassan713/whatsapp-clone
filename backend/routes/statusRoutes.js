// backend/routes/statusRoutes.js
const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { protect } = require('../middleware/authMiddleware');
const {
  createStatus, getStatuses, getMyStatuses, viewStatus, deleteStatus,
} = require('../controllers/statusController');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename:    (req, file, cb) => {
    const u = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `status-${u}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.post('/',                   protect, upload.single('media'), createStatus);
router.get('/',                    protect, getStatuses);
router.get('/my',                  protect, getMyStatuses);
router.put('/:statusId/view',      protect, viewStatus);
router.delete('/:statusId',        protect, deleteStatus);

module.exports = router;