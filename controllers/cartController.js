const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');

/**
 * Get or create user's cart
 * @param {ObjectId} userId 
 * @returns {Promise<Object>} Cart document
 */
async function getOrCreateUserCart(userId) {
  const db = getDB();
  let cart = await db.collection('cart').findOne({ userId });
  
  if (!cart) {
    const result = await db.collection('cart').insertOne({
      userId,
      products: [],
      createdAt: new Date(),
      updatedAt: new Date()
    });
    cart = await db.collection('cart').findOne({ _id: result.insertedId });
  }
  
  return cart;
}

/**
 * Validate product and get details
 * @param {string} productId 
 * @returns {Promise<Object>} Product document
 */
async function validateProduct(productId) {
  if (!ObjectId.isValid(productId)) {
    throw new Error('Invalid product ID format');
  }

  const db = getDB();
  const product = await db.collection('products').findOne({ 
    _id: new ObjectId(productId) 
  });

  if (!product) {
    throw new Error('Product not found');
  }

  return product;
}

// Create or get user's cart
async function getCart(req, res) {
  try {
    const cart = await getOrCreateUserCart(new ObjectId(req.user._id));
    
    // Get full product details
    const productIds = cart.products.map(p => new ObjectId(p.productId));
    const products = await db.collection('products').find({
      _id: { $in: productIds }
    }).toArray();

    const enrichedProducts = cart.products.map(cartItem => {
      const product = products.find(p => 
        p._id.toString() === cartItem.productId.toString()
      );
      return {
        ...product,
        quantity: cartItem.quantity,
        cartPrice: cartItem.price
      };
    });

    res.status(200).json({
      _id: cart._id,
      userId: cart.userId,
      products: enrichedProducts,
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'Error fetching cart',
      error: error.message 
    });
  }
}

// Add or update product in cart
async function addToCart(req, res) {
  try {
    const { productId, quantity = 1 } = req.body;
    const userId = new ObjectId(req.user._id);
    
    // Validate product
    const product = await validateProduct(productId);
    if (quantity > (product.stock || 10)) {
      return res.status(400).json({
        message: 'Quantity exceeds available stock',
        maxQuantity: product.stock
      });
    }

    const db = getDB();
    
    // Check if product already in cart
    const cart = await db.collection('cart').findOne({
      userId,
      'products.productId': new ObjectId(productId)
    });

    let result;
    if (cart) {
      // Update existing product quantity
      result = await db.collection('cart').updateOne(
        {
          userId,
          'products.productId': new ObjectId(productId)
        },
        {
          $set: { 
            'products.$.quantity': quantity,
            updatedAt: new Date()
          }
        }
      );
    } else {
      // Add new product to cart
      result = await db.collection('cart').updateOne(
        { userId },
        {
          $push: {
            products: {
              productId: new ObjectId(productId),
              quantity,
              price: product.price,
              name: product.name
            }
          },
          $set: { updatedAt: new Date() }
        },
        { upsert: true }
      );
    }

    res.status(200).json({
      message: 'Cart updated successfully',
      productId,
      quantity
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'Error updating cart',
      error: error.message 
    });
  }
}

// Increment product quantity
async function incrementProduct(req, res) {
  try {
    const { productId } = req.body;
    const userId = new ObjectId(req.user._id);
    
    const product = await validateProduct(productId);
    const db = getDB();

    // Check current quantity
    const cart = await db.collection('cart').findOne({
      userId,
      'products.productId': new ObjectId(productId)
    });

    if (!cart) {
      return res.status(404).json({ message: 'Product not in cart' });
    }

    const currentItem = cart.products.find(p => 
      p.productId.toString() === productId
    );
    const newQuantity = currentItem.quantity + 1;

    if (newQuantity > (product.stock || 10)) {
      return res.status(400).json({
        message: 'Maximum quantity reached',
        maxQuantity: product.stock,
        currentQuantity: currentItem.quantity
      });
    }

    await db.collection('cart').updateOne(
      {
        userId,
        'products.productId': new ObjectId(productId)
      },
      {
        $set: { 
          'products.$.quantity': newQuantity,
          updatedAt: new Date()
        }
      }
    );

    res.status(200).json({
      message: 'Quantity increased',
      productId,
      newQuantity
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'Error incrementing quantity',
      error: error.message 
    });
  }
}

// Decrement product quantity
async function decrementProduct(req, res) {
  try {
    const { productId } = req.body;
    const userId = new ObjectId(req.user._id);
    
    await validateProduct(productId);
    const db = getDB();

    // Get current cart item
    const cart = await db.collection('cart').findOne({
      userId,
      'products.productId': new ObjectId(productId)
    });

    if (!cart) {
      return res.status(404).json({ message: 'Product not in cart' });
    }

    const currentItem = cart.products.find(p => 
      p.productId.toString() === productId
    );
    const newQuantity = currentItem.quantity - 1;

    if (newQuantity <= 0) {
      // Remove product from cart
      await db.collection('cart').updateOne(
        { userId },
        {
          $pull: { 
            products: { productId: new ObjectId(productId) }
          },
          $set: { updatedAt: new Date() }
        }
      );
      return res.status(200).json({
        message: 'Product removed from cart',
        productId,
        removed: true
      });
    }

    // Update quantity
    await db.collection('cart').updateOne(
      {
        userId,
        'products.productId': new ObjectId(productId)
      },
      {
        $set: { 
          'products.$.quantity': newQuantity,
          updatedAt: new Date()
        }
      }
    );

    res.status(200).json({
      message: 'Quantity decreased',
      productId,
      newQuantity
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'Error decrementing quantity',
      error: error.message 
    });
  }
}

// Remove product from cart
async function removeFromCart(req, res) {
  try {
    const { productId } = req.body;
    const userId = new ObjectId(req.user._id);
    
    await validateProduct(productId);
    const db = getDB();

    const result = await db.collection('cart').updateOne(
      { userId },
      {
        $pull: { 
          products: { productId: new ObjectId(productId) }
        },
        $set: { updatedAt: new Date() }
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({ 
        message: 'Product not found in cart' 
      });
    }

    res.status(200).json({
      message: 'Product removed from cart',
      productId
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'Error removing product',
      error: error.message 
    });
  }
}

// Clear entire cart
async function clearCart(req, res) {
  try {
    const userId = new ObjectId(req.user._id);
    const db = getDB();

    const result = await db.collection('cart').updateOne(
      { userId },
      {
        $set: { 
          products: [],
          updatedAt: new Date()
        }
      }
    );

    res.status(200).json({
      message: 'Cart cleared successfully'
    });
  } catch (error) {
    res.status(500).json({ 
      message: 'Error clearing cart',
      error: error.message 
    });
  }
}

module.exports = {
  getCart,
  addToCart,
  incrementProduct,
  decrementProduct,
  removeFromCart,
  clearCart
};