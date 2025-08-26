const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');

// Get all products (public route) - excludes logged-in user's own products
async function getAllProducts(req, res) {
  try {
    const db = getDB();
    let query = {};
   

    // If user is logged in, exclude their own shop's products
    if (req.user) {

      const userShop = await db.collection('shops').findOne({
        ownerId: new ObjectId(req.user._id)
      });

      
      if (userShop) {
        query = {
          shopId: { $ne: userShop._id }
        };
        
      }
    }


    const result = await db.collection('products').find(query).toArray();


    res.status(200).json(result);

  } catch (error) {
    res.status(500).json({
      message: 'Error fetching products',
      error: error.message
    });
  }
}


async function getProducts(req, res) {
  try {
    const db = getDB();
    let query = {};
   

    // If user is logged in, exclude their own shop's products
    if (req.user) {

      const userShop = await db.collection('shops').findOne({
        ownerId: new ObjectId(req.user._id)
      });

      
      if (userShop) {
        query = {
          shopId: { $ne: userShop._id.toString() }
        };
        
      }
    }



    const result = await db.collection('products').find(query).toArray();

    res.status(200).json(result);

  } catch (error) {
    res.status(500).json({
      message: 'Error fetching products',
      error: error.message
    });
  }
}



// Add a new product (protected route - requires shop)
async function addProduct(req, res) {
  try {
    const product = req.body;
    const userId = new ObjectId(req.user._id);
    const db = getDB();

    // Check if user has a shop
    const userShop = await db.collection('shops').findOne({
      ownerId: userId
    });

    if (!userShop) {
      return res.status(403).json({
        message: "You must have a shop to add products"
      });
    }

    // Basic validation
    if (!product.name || !product.price) {
      return res.status(400).json({
        message: "Name and price are required"
      });
    }

    // Set shop association and timestamps
    const newProduct = {
      ...product,
      shopId: userShop._id,
      shopName: userShop.name,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: userId
    };

    const result = await db.collection('products').insertOne(newProduct);

    // Add product to shop's products array
    await db.collection('shops').updateOne(
      { _id: userShop._id },
      { $push: { products: result.insertedId } }
    );

    res.status(201).json({
      message: "Product created successfully",
      productId: result.insertedId
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error adding product',
      error: error.message
    });
  }
}

// Get products by category (public route) - excludes logged-in user's own products
async function getProductsByCategory(req, res) {
  try {
    const category = req.params.category;
    const db = getDB();

    let query = { category };

    // If user is logged in, exclude their own shop's products
    if (req.user) {
      const userShop = await db.collection('shops').findOne({
        ownerId: new ObjectId(req.user._id)
      });

      if (userShop) {
        query = {
          ...query,
          shopId: { $ne: userShop._id }
        };
      }
    }

    const result = await db.collection('products')
      .find(query)
      .toArray();

    if (result.length === 0) {
      return res.status(404).json({ message: "No products found" });
    }

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({
      message: 'Error getting products',
      error: error.message
    });
  }
}

// Get product details (public route)
async function getProductDetails(req, res) {
  try {
    const id = req.params.id;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product ID format" });
    }

    const query = { _id: new ObjectId(id) };
    const db = getDB();
    const result = await db.collection('products').findOne(query);

    if (!result) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({
      message: 'Error getting product',
      error: error.message
    });
  }
}

// Update a product (protected route - must be shop owner)
async function updateProduct(req, res) {
  try {
    const id = req.params.id;
    const productId = new ObjectId(id);
    const userId = new ObjectId(req.user._id);
    const updateData = req.body;
    const db = getDB();

    // Check if product exists
    const product = await db.collection('products').findOne({ _id: productId });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Check if product belongs to user's shop
    const userShop = await db.collection('shops').findOne({
      ownerId: userId,
      _id: new ObjectId(product.shopId)
    });

    if (!userShop) {

      return res.status(403).json({
        message: "You can only update products from your own shop"
      });
    }

    delete updateData._id; 
    delete product._id
    const updateDoc = {
      $set: {
        ...product,...updateData,
        updatedAt: new Date()
      }
    };

   
    const result = await db.collection('products').updateOne(
      { _id: productId },
      updateDoc
    );

    res.status(200).json({
      message: "Product updated successfully",
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error("Detailed error:", error); 
    res.status(500).json({
      message: "Error updating product",
      error: error.message
    });
  }
}


// Delete a product (protected route - must be shop owner)
async function deleteProduct(req, res) {
  try {
    const id = req.params.id;
    const userId = new ObjectId(req.user._id);
    const db = getDB();

    // First verify the product exists and belongs to user's shop
    const product = await db.collection('products').findOne({
      _id: new ObjectId(id)
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const userShop = await db.collection('shops').findOne({
      ownerId: userId,
      _id: product.shopId
    });

    if (!userShop) {
      return res.status(403).json({
        message: "You can only delete products from your own shop"
      });
    }

    // Remove from products collection
    const deleteResult = await db.collection('products').deleteOne({
      _id: new ObjectId(id)
    });

    // Remove from shop's products array
    await db.collection('shops').updateOne(
      { _id: userShop._id },
      { $pull: { products: new ObjectId(id) } }
    );

    res.status(200).json({
      message: "Product deleted successfully",
      deletedCount: deleteResult.deletedCount
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting product",
      error: error.message
    });
  }
}

module.exports = {
  getAllProducts,
  getProducts,
  addProduct,
  getProductsByCategory,
  getProductDetails,
  updateProduct,
  deleteProduct,
};