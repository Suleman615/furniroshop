const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

// Create payment intent
router.post('/create-intent', paymentController.createPaymentIntent);

// Save payment info
router.post('/info', paymentController.savePaymentInfo);

// Get payment history
router.get('/history/:userId', paymentController.getPaymentHistory);

module.exports = router;