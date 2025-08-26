const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authenticate = require('../middleware/auth');

// Public routes (no authentication required)
router.get('/', productController.getAllProducts);

router.get('/get',authenticate, productController.getProducts);

router.get('/category/:category', productController.getProductsByCategory);
router.get('/:id', productController.getProductDetails);

// Protected routes (require authentication)
router.post('/add', authenticate, productController.addProduct);
router.put('/update/:id', authenticate, productController.updateProduct);
router.delete('/:id', authenticate, productController.deleteProduct);

module.exports = router;



// product detail 
// {
//     _id: ObjectId,
//     name: String,
//     description: String,
//     price: Number,
//     category: String,
//     stock: Number,
//     shopId: ObjectId, // Reference to shops collection
//     shopName: String, // Denormalized for easier queries
//     createdAt: Date,
//     updatedAt: Date,
//     createdBy: ObjectId // Reference to users collection
//   }