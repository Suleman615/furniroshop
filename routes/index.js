const express = require('express');
const router = express.Router();

// Import route files
const productRoutes = require('./products');
const cartRoutes = require('./cart');
const userRoutes = require('./users');
const paymentRoutes = require('./payments');
const shopRoutes = require('./shop'); 
const s3Routes = require('./s3');

// Setup routes
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/users', userRoutes);
router.use('/payments', paymentRoutes);
router.use('/shops', shopRoutes);
router.use('/s3', s3Routes);


// Base route
router.get('/', (req, res) => {
  res.send('Hello World!');
});

module.exports = router;