const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');
const authenticate = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

// Create shop (user can have only one)
router.post('/create', shopController.createShop);

// Get user's shop by user ID
router.get('/get-shop', shopController.getMyShop);



// get Shop by Shop ID 
router.get('/:id', shopController.getShopDetails);

// get shop products
router.get('/products/:id', shopController.getShopProducts);


// Update shop
router.patch('/update',  shopController.updateShop);

// Delete shop (soft delete)
router.delete('/soft-delete', shopController.deleteShop);

module.exports = router;



// shop details
// {
//     _id: ObjectId,
//     name: String,
//     description: String,
//     address: String,
//     ownerId: ObjectId, // Reference to users collection
//     products: [ObjectId], // Array of product IDs
//     createdAt: Date,
//     updatedAt: Date,
//     isActive: Boolean
//   }