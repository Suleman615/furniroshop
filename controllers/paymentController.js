const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');
const stripe = require('stripe')(process.env.PAYMENT_SECRET);

// Create payment intent
async function createPaymentIntent(req, res) {
  try {
    const { price } = req.body;

    if (!price || isNaN(price) || price <= 0) {
      return res.status(400).json({ message: "Invalid price value" });
    }

    const amount = parseInt(price) * 100;

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      payment_method_types: ["card"],
    });

    res.send({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to create payment intent", error });
  }
}

// Save payment info
async function savePaymentInfo(req, res) {
  try {
    const paymentInfo = req.body;
    const {
      transactionId,
      amount,
      userId,
      cartId,
      products,
      paymentMethod,
      date
    } = paymentInfo;

    // Validation
    if (!transactionId || !amount || !userId || !cartId || !products) {
      return res.status(400).json({ message: "Missing required payment fields" });
    }

    const db = getDB();
    
    // 1. Save payment record
    const newPayment = {
      transactionId,
      amount,
      userId,
      cartId,
      products,
      paymentMethod: paymentMethod || "card",
      date: date || new Date(),
      status: "completed"
    };

    const result = await db.collection('payments').insertOne(newPayment);

    // 2. Clear products from cart
    await db.collection('cart').updateOne(
      { _id: new ObjectId(cartId) },
      { $set: { products: [] } }
    );

    // 3. Add to user's purchase history
    await db.collection('users').updateOne(
      { _id: new ObjectId(userId) },
      {
        $push: {
          purchaseHistory: { $each: products }
        }
      }
    );

    res.status(201).json({ message: "Payment recorded and cart cleared", result });
  } catch (error) {
    res.status(500).json({ message: "Error processing payment", error });
  }
}

// Get payment history
async function getPaymentHistory(req, res) {
  try {
    const userId = req.params.userId;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const db = getDB();
    const query = { userId: userId };
    const paymentHistory = await db.collection('payments').find(query).sort({ date: -1 }).toArray();

    res.status(200).json(paymentHistory);
  } catch (error) {
    res.status(500).json({ message: "Error fetching payment history", error });
  }
}

module.exports = {
  createPaymentIntent,
  savePaymentInfo,
  getPaymentHistory
};