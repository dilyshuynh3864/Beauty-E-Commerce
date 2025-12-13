var express = require('express');
var router = express.Router();
const {
    getHome, getCart, getPurchase, getForum, postID, postVote, exclusiveVote,
    login, authenticateLogin, createAccount, processRegistration,
    logout, getAccount, checkUsernameAvailability, forgotPassword, 
    processForgotPassword, resetPassword, processResetPassword,
    getBlogProfiles, getBlogPage, getBlogContent, addComment,
    cartUpdate, deleteCartItem, deleteSelectedCartItems, getSiteMap
} = require("../controllers/index");

// Main routes
router.get('/', getHome)
router.get('/cart', getCart)
router.get('/forum', getForum)
router.get('/purchase', getPurchase)
router.get('/discussion-page/:postId', postID)
router.get('/sitemap', getSiteMap);

// Blog routes
router.get('/blog-profiles', getBlogProfiles)
router.get('/blog-page/:authorId', getBlogPage)
router.get('/blog-content/:postId', getBlogContent)
router.post('/blog-content/:postId/comment', addComment)

// API routes
router.post('/api/vote', postVote)
router.get('/api/post/:postId/votes', exclusiveVote)
router.get('/api/check-username', checkUsernameAvailability);
router.post('/api/cart/update', cartUpdate)
router.delete('/api/cart/item/:productId', deleteCartItem)
router.delete('/api/cart/selected', deleteSelectedCartItems) 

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

// 


module.exports = router;