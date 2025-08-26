const express = require('express');
const router = express.Router();
// const authenticate = require('../middleware/auth');
const userController = require('../controllers/userController');


router.get('/', userController.getAllUsers);

// Register new user
router.post('/register', userController.registerUser);

// User login - DON'T protect this route with auth middleware
router.post('/login', userController.loginUser);

// Protected routes - these need authentication
// router.get('/profile', authenticate, userController.getProfile);

module.exports = router;