const { getDB } = require('../config/db');
const { ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();




// get all users 
async function getAllUsers(req, res) {
  try {
    const db = getDB();
   // 4. Execute query with timeout
    const users = await db.collection('users')
      .find({})
      .project({ password: 0 }) // Exclude sensitive data
      .maxTimeMS(5000) // 5 second timeout
      .toArray();

    // 5. Check if results are empty (not necessarily an error)
    if (!users || users.length === 0) {
      return res.status(200).json({ 
        message: 'No users found', 
        data: [] 
      });
    }

    // 6. Return successful response
    res.status(200).json({
      message: 'Users retrieved successfully',
      count: users.length,
      data: users
    });


  } catch(error) {
    res.status(500).json({ message: "Failed to find users", error });

  }
}

// Register new user
async function registerUser(req, res) {
  try {
    const { name, email, password } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    // Password strength validation
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long" });
    }

    const db = getDB();

    // Check if user already exists
    const existingUser = await db.collection('users').findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists with this email" });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user
    const newUser = {
      name,
      email,
      isActive:true,
      password: hashedPassword,
      createdAt: new Date(),
      purchaseHistory: []
    };

    const result = await db.collection('users').insertOne(newUser);

    // Create empty cart for the user
    await db.collection('cart').insertOne({
      userId: result.insertedId,
      products: []
    });

    res.status(201).json({ message: "User registered successfully", userId: result.insertedId });
  } catch (error) {
    res.status(500).json({ message: "Registration failed", error });
  }
}

// User login
async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    // 1. Input validation and normalization
    if (!email || !password) {
      return res.status(400).json({ 
        message: "Email and password are required",
        code: "MISSING_CREDENTIALS"
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const db = getDB();

    // 2. Find user by normalized email
    const user = await db.collection('users').findOne(
      { email: normalizedEmail },
      { 
        projection: {
          _id: 1,
          name: 1,
          email: 1,
          password: 1,
          createdAt: 1,
          loginAttempts: 1,
          lastLoginAttempt: 1,
          isActive: 1
        }
      }
    );

    // 3. Check if account is active
    if (user && user.isActive === false) {
      return res.status(403).json({
        message: "Account is deactivated",
        code: "ACCOUNT_DEACTIVATED"
      });
    }

    // 4. Account lockout check
    const MAX_ATTEMPTS = 10;
    const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes
    
    if (user?.loginAttempts >= MAX_ATTEMPTS && 
        new Date() - new Date(user.lastLoginAttempt) < LOCKOUT_DURATION) {
      return res.status(429).json({
        message: "Account temporarily locked. Try again later.",
        code: "ACCOUNT_LOCKED",
        retryAfter: LOCKOUT_DURATION
      });
    }

    // 5. Validate credentials
    if (!user || !(await bcrypt.compare(password, user.password))) {
      // Update failed attempt count
      if (user) {
        await db.collection('users').updateOne(
          { _id: user._id },
          { 
            $inc: { loginAttempts: 1 },
            $set: { lastLoginAttempt: new Date() }
          }
        );
      }

      return res.status(401).json({
        message: "Invalid email or password",
        code: "INVALID_CREDENTIALS"
      });
    }

    // 6. Reset login attempts on success
    await db.collection('users').updateOne(
      { _id: user._id },
      { 
        $set: { 
          loginAttempts: 0,
          lastLoginAttempt: null,
          lastLogin: new Date() 
        }
      }
    );

    // 7. Create JWT token with 15-day expiration
    const token = jwt.sign(
      {
        userId: user._id,
        email: user.email,
        scope: ['user']
      },
      process.env.JWT_SECRET,
      { 
        expiresIn: '15d', // 15 days
        issuer: 'your-domain.com',
        audience: 'your-domain.com'
      }
    );

    // 8. Set secure HTTP-only cookie
    const fifteenDaysInMs = 15 * 24 * 60 * 60 * 1000;
    res.cookie('authToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: fifteenDaysInMs,
      path: '/',
      domain: process.env.COOKIE_DOMAIN || undefined
    });

    // 9. Return response
    res.status(200).json({
      message: "Login successful",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
       
      },
       authToken : token,
      expiresIn: fifteenDaysInMs
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      message: "Authentication failed",
      code: "AUTH_FAILURE"
    });
  }
}




module.exports = {
  registerUser,
  loginUser,
  getAllUsers
};