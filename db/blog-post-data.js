// Seed data for blog posts
require('dotenv').config();
const blogPosts = require('../data/blogPosts.json');
const BlogPost = require('./blog-post');

// Delete all existing blog posts and insert new ones
BlogPost.deleteMany({})
    .then(() => {
        console.log('Current blog posts are removed!');
        
        // Transform dates to proper Date objects
        const transformedPosts = blogPosts.map(post => ({
            ...post,
            createdAt: new Date(post.createdAt),
            updatedAt: new Date(post.updatedAt)
        }));
        
        return BlogPost.insertMany(transformedPosts);
    })
    .then(() => {
        console.log('New blog posts are saved!');
        process.exit();
    })
    .catch((error) => {
        console.log('Error:', error.message);
        process.exit(1);
    });
