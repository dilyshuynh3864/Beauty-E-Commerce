const express = require('express');
const router = express.Router();
const User = require('../db/user');

// GET /users - Get all users
router.get('/', async (req, res) => {
    try {
        console.log('🔍 Fetching users from database...');
        const users = await User.find({}).select('userId username email avatar role status');
        console.log(`📊 Found ${users.length} users`);

        res.json({
            success: true,
            users: users,
            total: users.length
        });
    } catch (err) {
        console.error('❌ Error fetching users:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch users',
            details: err.message
        });
    }
});

// GET /users/:userId - Get specific user
router.get('/:userId', async (req, res) => {
    try {
        console.log('🔍 Fetching user by ID:', req.params.userId);
        const user = await User.findOne({ userId: req.params.userId })
            .select('userId username email avatar role status firstName lastName');

        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        res.json({
            success: true,
            user: user
        });
    } catch (err) {
        console.error('❌ Error fetching user:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch user',
            details: err.message
        });
    }
});

// GET /users/search/:query - Search users by username from database
router.get('/search/:query', async (req, res) => {
    try {
        const query = req.params.query;
        console.log('🔍 Searching users in database for:', query);

        if (!query || query.trim().length < 2) {
            return res.json({
                success: false,
                error: 'Search query must be at least 2 characters long'
            });
        }

        // Search for users with username containing the query (case-insensitive)
        const users = await User.find({
            username: { $regex: query.trim(), $options: 'i' }
        })
            .select('userId username avatar status')
            .limit(10)
            .exec();

        console.log(`📊 Found ${users.length} users matching "${query}" in database`);

        res.json({
            success: true,
            users: users.map(user => ({
                userId: user.userId,
                username: user.username,
                avatar: user.avatar || '/images/user-ava-1.png',
                status: user.status || 'active'
            })),
            query: query,
            total: users.length
        });
    } catch (err) {
        console.error('❌ Error searching users in database:', err);
        res.status(500).json({
            success: false,
            error: 'Failed to search users',
            details: err.message
        });
    }
});

module.exports = router;