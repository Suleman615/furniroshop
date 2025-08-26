const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');








// Create a new shop (user can have only one)
async function createShop(req, res) {
  try {
    const { name, description } = req.body;
    const userId = new ObjectId(req.user._id);
    const db = getDB();

    // Check if user already has a shop
    const existingShop = await db.collection('shops').findOne({ ownerId: userId });
    if (existingShop) {
      return res.status(400).json({
        message: "User already has a shop",
        shopId: existingShop._id
      });
    }

    // Basic validation
    if (!name) {
      return res.status(400).json({ message: "Name is required" });
    }

    const newShop = {
      name,
      description: description || '',
      ownerId: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      products: [], // Array of product IDs
      isActive: true
    };

    const result = await db.collection('shops').insertOne(newShop);

    res.status(201).json({
      message: "Shop created successfully",
      shopId: result.insertedId
    });
  } catch (error) {
    res.status(500).json({
      message: "Error creating shop",
      error: error.message
    });
  }
}

// Get user's shop by user ID
async function getMyShop(req, res) {
  try {
    const userId = new ObjectId(req.user._id);
    const db = getDB();

    const shop = await db.collection('shops').findOne({ ownerId: userId });
    if (!shop) {
      return res.status(404).json({ message: "No shop found for this user" });
    }

    res.status(200).json(shop);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching shop",
      error: error.message
    });
  }
}

// get shop by shopID 
async function getShopDetails(req, res) {
  try {
    const id = req.params.id;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid shop ID format" });
    }

    const query = { _id: new ObjectId(id) };
    const db = getDB();
    const result = await db.collection('shops').findOne(query);

    if (!result) {
      return res.status(404).json({ message: "Shop not found" });
    }

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({
      message: 'Error getting Shop',
      error: error.message
    });
  }
}


// get shop products
async function getShopProducts(req, res) {
  try {
    const id = req.params.id;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid shop ID format" });
    }

    const query = { shopId: new ObjectId(id) };
    const query2 = { shopId: id };
    const db = getDB();
    const result1 = await db.collection('products').find(query).toArray();
    const result2 = await db.collection('products').find(query2).toArray();
    const result = [...result1, ...result2];

    if (!result || result.length === 0) {
      return res.status(404).json({ message: "No products found for this shop" });

    }

    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({
      message: 'Error getting Shop products',
      error: error.message
    });
  }
}





// Update shop details
async function updateShop(req, res) {
  try {
    const userId = new ObjectId(req.user._id);
    const db = getDB();

    // Check if user has a shop
    const existingShop = await db.collection('shops').findOne({ ownerId: userId });
    if (!existingShop) {
      return res.status(404).json({ message: "No shop found to update" });
    }

    // Initialize update data
    const updateData = {
      updatedAt: new Date()
    };

    // Handle regular fields (from JSON body)
    if (req.body) {
      try {

        // Add valid parameters
        for (const [key, value] of Object.entries(req.body)) {
          if (value !== undefined) {
            updateData[key] = value;
          }
        }
      } catch (e) {
        console.error('Error parsing JSON data:', e);
      }
    }



    // Perform the update
    const result = await db.collection('shops').updateOne(
      { ownerId: userId },
      { $set: updateData }
    );

    res.status(200).json({
      message: "Shop updated successfully",
      modifiedCount: result.modifiedCount,
      updatedFields: Object.keys(updateData).filter(key => key !== 'updatedAt'),
      imageUrls: {
        coverImage: updateData.coverImage,
        profileImage: updateData.profileImage
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Error updating shop",
      error: error.message
    });
  }
}

// Delete shop (soft delete)
async function deleteShop(req, res) {
  try {
    const userId = new ObjectId(req.user._id);
    const db = getDB();

    // Check if shop exists
    const shop = await db.collection('shops').findOne({ ownerId: userId });
    if (!shop) {
      return res.status(404).json({ message: "No shop found to delete" });
    }

    // Check if shop has products
    if (shop.products && shop.products.length > 0) {
      return res.status(400).json({
        message: "Cannot delete shop with existing products",
        productCount: shop.products.length
      });
    }

    // Soft delete (set isActive to false)
    const result = await db.collection('shops').updateOne(
      { ownerId: userId },
      { $set: { isActive: false, updatedAt: new Date() } }
    );

    res.status(200).json({
      message: "Shop deactivated successfully",
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting shop",
      error: error.message
    });
  }
}

module.exports = {
  createShop,
  getMyShop,
  updateShop,
  deleteShop,
  getShopDetails,
  getShopProducts,

};