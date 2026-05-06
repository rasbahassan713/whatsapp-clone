// backend/routes/starRoutes.js
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { starMessage, getStarredMessages } = require('../controllers/starController');

router.put('/:messageId',   protect, starMessage);
router.get('/',             protect, getStarredMessages);

module.exports = router;