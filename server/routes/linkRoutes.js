const express = require('express');
const { createLink, getMyLinks, deleteLink } = require('../controllers/linkController');
const { getLinkAnalytics } = require('../controllers/analyticsController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Protected routes must be defined BEFORE /:id if we had param conflicts — here paths are explicit
router.post('/', createLink);
router.get('/mine', requireAuth, getMyLinks);
router.get('/:id/analytics', requireAuth, getLinkAnalytics);
router.delete('/:id', requireAuth, deleteLink);

module.exports = router;
