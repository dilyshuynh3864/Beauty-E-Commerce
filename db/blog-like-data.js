// Seed data for blog likes
require('dotenv').config();
const blogLikes = require('../data/blogLikes.json');
const BlogLike = require('./blog-like');

// Delete all existing blog likes and insert new ones
BlogLike.deleteMany({})
    .then(() => {
        console.log('Current blog likes are removed!');
        
        // Transform the object format to array of documents
        const transformedLikes = Object.entries(blogLikes).map(([postId, likes]) => ({
            postId: postId,
            likes: likes
        }));
        
        return BlogLike.insertMany(transformedLikes);
    })
    .then(() => {
        console.log('New blog likes are saved!');
        process.exit();
    })
    .catch((error) => {
        console.log('Error:', error.message);
        process.exit(1);
    });
