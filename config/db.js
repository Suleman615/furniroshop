const { MongoClient, ServerApiVersion } = require('mongodb');


console.log(process.env.DB_USER, process.env.DB_PASSWORD)
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@my-shop.jdkfz.mongodb.net/?retryWrites=true&w=majority&appName=my-shop`;
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
  connectTimeoutMS: 10000, // 10 seconds timeout
  socketTimeoutMS: 45000, // 45 seconds timeout
});

let db;
let isConnected = false;

async function connectDB() {
  try {
    if (!isConnected) {
      console.log('Connecting to database...');
      await client.connect();
      console.log("Connected to MongoDB");

      db = client.db("myshop");
      isConnected = true;
    }
    return db;
  } catch (error) {
    console.error("MongoDB Connection Error Details:");
    console.error("- Error name:", error.name);
    console.error("- Error message:", error.message);
    console.error("- Error code:", error.code);
    if (error.stack) {
      console.error("- Stack trace:", error.stack);
    }
    throw error;
  }
}

function getDB() {
  if (!isConnected) {
    throw new Error('Database not connected. Call connectDB() first.');
  }
  return db;
}

module.exports = { connectDB, getDB };
