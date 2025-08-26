const express = require('express');
const s3 = require('../controllers/s3Controllers');
const authenticate = require('../middleware/auth');
const router = express.Router();
const multer = require('multer');


// All routes require authentication
router.use(authenticate);

router.get('/s3url', s3.generateUploadURL);

const upload = multer({ storage: multer.memoryStorage() });

router.post('/upload-multiple', upload.array('images', 10), s3.uploadMultipleFiles);


module.exports = router;

