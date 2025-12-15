var express = require('express');
var router = express.Router();
const fs = require('fs');
const path = require('path');
const {
    getHome, getCart, getPurhase, getForum, postID, postVote, exclusiveVote,
    login, authenticateLogin, createAccount, processRegistration,
    logout, getAccount, checkUsernameAvailability, forgotPassword,
    processForgotPassword, resetPassword, processResetPassword,
    changePassword, verifyCurrentPassword, requireAuth, createPost,
    updatePost, deletePost
} = require("../controllers/index");

// Main routes
router.get('/', getHome)
router.get('/cart', getCart)
router.get('/forum', getForum)

// API routes - MUST come before parameterized routes
// Authentication check endpoint
router.get('/api/check-auth', (req, res) => {
    if (req.session && req.session.user) {
        res.json({
            authenticated: true,
            user: {
                username: req.session.user.username,
                userId: req.session.user.userId
            }
        });
    } else {
        res.json({ authenticated: false });
    }
});

// API route to serve posts.json
router.get('/api/posts', (req, res) => {
    try {
        const postsPath = path.join(__dirname, '..', 'data', 'posts.json');
        console.log('📂 Reading posts from:', postsPath);

        if (!fs.existsSync(postsPath)) {
            console.error('❌ posts.json file not found at:', postsPath);
            return res.status(404).json({ error: 'Posts file not found' });
        }

        const postsData = JSON.parse(fs.readFileSync(postsPath, 'utf8'));
        console.log(`✅ Serving ${postsData.length} posts via API`);
        res.json(postsData);
    } catch (error) {
        console.error('❌ Error reading posts.json:', error);
        res.status(500).json({ error: 'Failed to load posts data', details: error.message });
    }
});

// POST endpoint for creating new posts
router.post('/api/posts', requireAuth, createPost);

// PUT endpoint for updating posts - MUST be before DELETE
router.put('/api/posts/:postId', requireAuth, (req, res, next) => {
    console.log(`📝 PUT request received for post ${req.params.postId}`);
    updatePost(req, res, next);
});

// DELETE endpoint for deleting posts
router.delete('/api/posts/:postId', requireAuth, (req, res, next) => {
    console.log(`🗑️ DELETE request received for post ${req.params.postId}`);
    deletePost(req, res, next);
});

// Vote endpoints
router.post('/api/vote', postVote)
router.get('/api/post/:postId/votes', exclusiveVote)

// Other API routes
router.get('/api/check-username', checkUsernameAvailability);
router.post('/api/verify-password', verifyCurrentPassword);
router.post('/api/change-password', changePassword);

// Discussion page route - comes AFTER API routes
router.get('/discussion-page/:postId', postID)

// Authentication routes
router.get('/login', login);
router.post('/login', authenticateLogin);
router.get('/create-account', createAccount);
router.post('/create-account', processRegistration);
router.post('/logout', logout);

// Protected routes
router.get('/account', getAccount);

// Forgot Password routes
router.get('/forgot-password', forgotPassword);
router.post('/forgot-password', processForgotPassword);

// Reset Password routes
router.get('/reset-password', resetPassword);
router.post('/reset-password', processResetPassword);

// Register page
router.get('/register', (req, res) => {
    res.render('register');
});

module.exports = router;