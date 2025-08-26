// utils/dbIndexes.js
const { getDB } = require('../config/db');

async function createUserIndexes() {
  try {
    const db = await getDB();
    
    await db.collection('users').createIndexes([
      {
        key: { email: 1 },
        unique: true,
        collation: { 
          locale: 'en', 
          strength: 2 // Case-insensitive comparison
        }
      },
      {
        key: { lastLoginAttempt: 1 },
        expireAfterSeconds: 86400 // Auto-delete after 24h
      },
      {
        key: { createdAt: 1 }
      },
      {
        key: { isActive: 1, isVerified: 1 }
      }
    ]);
    
    console.log('User indexes created successfully');
  } catch (error) {
    console.error('Error creating indexes:', error);
    throw error;
  }
}

module.exports = { createUserIndexes };