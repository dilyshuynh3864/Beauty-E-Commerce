// Seed data for posts
const postsArray = require('../data/posts.json');
const Post = require('./post');

// Delete all existing posts
Post.deleteMany({})
    .then(() => {
        console.log('Current posts are removed!');

        // Transform the JSON array into individual post documents
        const transformedPosts = postsArray.map(post => ({
            post_id: post.post_id,
            user_id: post.user_id,
            title: post.title,
            body: post.body,
            category: post.category,
            created_date: new Date(post.created_date),
            images: post.images || [],
            comments: (post.comments || []).map(comment => ({
                comment_id: comment.comment_id,
                post_id: comment.post_id,
                user_id: comment.user_id,
                comment_text: comment.comment_text,
                timestamp: new Date(comment.timestamp),
                parent_comment_id: comment.parent_comment_id || null
            }))
        }));

        // Insert the transformed posts
        return Post.insertMany(transformedPosts);
    })
    .then(() => {
        console.log('New posts are saved!');
        process.exit();
    })
    .catch((error) => {
        console.log('Error:', error.message);
        process.exit(1);
    });