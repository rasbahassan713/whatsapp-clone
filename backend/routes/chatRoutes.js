// backend/routes/chatRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { accessChat, getMyChats } = require('../controllers/chatController');

router.post('/', protect, accessChat);
router.get('/', protect, getMyChats);

module.exports = router;