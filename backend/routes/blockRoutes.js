// backend/routes/blockRoutes.js
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  blockUser, unblockUser, getBlockedList, checkBlocked,
} = require('../controllers/blockController');

router.post('/:userId',           protect, blockUser);
router.delete('/:userId',         protect, unblockUser);
router.get('/',                   protect, getBlockedList);
router.get('/check/:userId',      protect, checkBlocked);

module.exports = router;