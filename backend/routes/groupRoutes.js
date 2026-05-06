

// backend/routes/groupRoutes.js
const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { protect } = require('../middleware/authMiddleware');
const {
  createGroup, getMyGroups, getGroupById, updateGroup,
  deleteGroup, addMember, removeMember,
  sendGroupMessage, getGroupMessages, markGroupSeen, clearGroupChat,
} = require('../controllers/groupController');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename:    (req, file, cb) => {
    const u = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `group-${u}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.post('/',                                 protect, upload.single('avatar'), createGroup);
router.get('/',                                  protect, getMyGroups);
router.get('/:groupId',                          protect, getGroupById);
router.put('/:groupId',                          protect, upload.single('avatar'), updateGroup);
router.delete('/:groupId',                       protect, deleteGroup);
router.post('/:groupId/members',                 protect, addMember);
router.delete('/:groupId/members/:userId',       protect, removeMember);
router.post('/:groupId/messages',                protect, upload.single('file'), sendGroupMessage);
router.get('/:groupId/messages',                 protect, getGroupMessages);
router.put('/:groupId/messages/seen',            protect, markGroupSeen);
router.delete('/:groupId/clear',                 protect, clearGroupChat);

module.exports = router;