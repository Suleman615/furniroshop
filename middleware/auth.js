const jwt = require('jsonwebtoken');
const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');
require('dotenv').config();

async function authenticate(req, res, next) {
  try {
    // 1. Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({ 
        success: false,
        message: "Authorization header missing" 
      });
    }

    // 2. Extract token
    const token = authHeader.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false,
        message: "Authentication token missing" 
      });
    }

    // 3. Verify token
    if (!process.env.JWT_SECRET) {
      console.error('JWT_SECRET is not configured');
      return res.status(500).json({
        success: false,
        message: "Server configuration error"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 4. Validate user ID
    if (!decoded.userId || !ObjectId.isValid(decoded.userId)) {
      return res.status(401).json({ 
        success: false,
        message: "Invalid token payload" 
      });
    }

    // 5. Find user in database
    const db = getDB();
    const user = await db.collection('users').findOne({ 
      _id: new ObjectId(decoded.userId) 
    }, {
      projection: {
        password: 0 // Exclude password from returned user object
      }
    });

    if (!user) {
      return res.status(401).json({ 
        success: false,
        message: "User not found" 
      });
    }

    // 6. Attach user to request
    req.user = user;
    req.token = token;
    next();

  } catch (error) {
    console.error('Authentication error:', error);
    
    let status = 500;
    let message = "Authentication failed";

    if (error.name === 'JsonWebTokenError') {
      status = 401;
      message = "Invalid token";
    } else if (error.name === 'TokenExpiredError') {
      status = 401;
      message = "Token expired";
    } else if (error.name === 'MongoError') {
      message = "Database error during authentication";
    }

    res.status(status).json({ 
      success: false,
      message,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

module.exports = authenticate;