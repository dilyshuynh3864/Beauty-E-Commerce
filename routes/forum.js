const express = require('express');
const router = express.Router();
const forumController = require('../controllers/forum');

// GET routes
router.get('/', forumController.getForum);
router.get('/discussion-page/:postId', forumController.postID);

// API routes
router.get('/api/users/forum', forumController.apiUser);
router.get('/api/posts', forumController.apiPost);
router.get('/api/post/:postId/votes', forumController.exclusiveVote);
router.get('/api/search/posts', forumController.searchPosts);

// POST routes
router.post('/api/posts', forumController.createPost);
router.post('/api/vote', forumController.postVote);
router.post('/api/posts/:postId/comments', forumController.addForumComment);

// PUT routes
router.put('/api/posts/:postId', forumController.updatePostApi);
router.put('/api/posts/:postId/comments/:commentId', forumController.updateComment);

// DELETE routes
router.delete('/api/posts/:postId', forumController.deletePost);
router.delete('/api/posts/:postId/comments/:commentId', forumController.deleteForumComment);

module.exports = router;