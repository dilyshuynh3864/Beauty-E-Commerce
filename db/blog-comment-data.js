// Seed data for blog comments
require('dotenv').config();
const blogComments = require('../data/blogComments.json');
const BlogComment = require('./blog-comment');

// Delete all existing blog comments and insert new ones
BlogComment.deleteMany({})
    .then(() => {
        console.log('Current blog comments are removed!');
        
        // Transform timestamps to proper Date objects
        const transformedComments = blogComments.map(postComments => ({
            postId: postComments.postId,
            comments: postComments.comments.map(comment => ({
                ...comment,
                timestamp: new Date(comment.timestamp)
            }))
        }));
        
        return BlogComment.insertMany(transformedComments);
    })
    .then(() => {
        console.log('New blog comments are saved!');
        process.exit();
    })
    .catch((error) => {
        console.log('Error:', error.message);
        process.exit(1);
    });
