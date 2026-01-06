// Seed data for users - migrate from JSON to database
require('dotenv').config();
const mongoose = require('mongoose');
const usersArray = require('../data/users.json');
const User = require('./user');

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/beautyForum';

console.log('MongoDB URI:', MONGODB_URI);

async function connectToDatabase() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB successfully');
        return true;
    } catch (error) {
        console.error('❌ MongoDB connection error:', error);
        return false;
    }
}