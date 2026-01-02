const express = require('express');
const router = express.Router();
const Post = require('../db/post');

// GET /posts
router.get('/', async (req, res) => {
    try {
        console.log('🔍 Fetching posts from database...');
        const posts = await Post.find({}).sort({ created_date: -1 });
        console.log(`📊 Found ${posts.length} posts`);

        res.render('posts', {
            posts: posts,
            user: req.session && req.session.user ? req.session.user : null
        });
    } catch (err) {
        console.error('❌ Error fetching posts:', err);
        res.status(500).send('Error loading posts: ' + err.message);
    }
});

// GET /posts/:id
router.get('/:id', async (req, res) => {
    try {
        console.log('🔍 Fetching post by ID:', req.params.id);
        const post = await Post.findOne({ post_id: parseInt(req.params.id) });

        if (!post) {
            return res.status(404).send('Post not found');
        }

        res.render('post-detail', {
            post: post,
            user: req.session && req.session.user ? req.session.user : null
        });
    } catch (err) {
        console.error('❌ Error fetching post:', err);
        res.status(404).send('Post not found: ' + err.message);
    }
});

module.exports = router;
