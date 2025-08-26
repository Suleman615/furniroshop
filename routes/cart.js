const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/auth');
const cartController = require('../controllers/cartController');

// All routes require authentication
router.use(authenticate);



// Add item to cart
router.post('/add-item', cartController.addToCart);

// Increment 
router.post('/increment', cartController.incrementProduct);

// Decrement 


// Get cart item by ID
// router.get('/item/:id', cartController.getCartItem);

// Get cart contents
router.get('/:id', cartController.getCart);

// Remove item from cart
router.delete('/item', cartController.removeFromCart);

module.exports = router;