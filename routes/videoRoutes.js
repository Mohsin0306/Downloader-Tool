const express = require('express');
const router = express.Router();
const videoController = require('../controllers/videoController');

router.get('/info', videoController.getMediaInfo);
router.get('/download', videoController.downloadVideo);
router.get('/thumbnail', videoController.getThumbnail);

module.exports = router;
