// Import necessary modules and controllers
const express = require('express');
const router = express.Router();
const forumController = require('../controllers/forum');

// Main forum route
router.get('/', forumController.getForum);

// API routes - Make sure this route exists
router.get('/api/posts/load-more', forumController.loadMorePosts);

// Other API routes
router.get('/api/users', forumController.apiUser);
router.get('/api/posts', forumController.apiPost);

// Post management routes
router.post('/api/posts', forumController.createPost);
router.put('/api/posts/:postId', forumController.updatePost);
router.delete('/api/posts/:postId', forumController.deletePost);

// Comment management routes
router.post('/api/posts/:postId/comments', forumController.addForumComment);
router.put('/api/posts/:postId/comments/:commentId', forumController.updateComment);
router.delete('/api/posts/:postId/comments/:commentId', forumController.deleteForumComment);

// Vote routes
router.post('/api/vote', forumController.postVote);
router.get('/api/posts/:postId/votes', forumController.exclusiveVote);

// Search routes
router.get('/api/posts/search', forumController.searchPosts);

// Individual post route (should be last to avoid conflicts)
router.get('/:postId', forumController.postID);

module.exports = router;