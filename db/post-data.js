// Seed data for posts
const posts = require('../data/posts.json');
const Post = require('./post');

// Delete the collection if it exists
Post.collection
    .drop()
    .then(() => {
        console.log('Current posts are removed!');

        // Then insert data
        Post.insertMany(posts)
            .then(() => {
                console.log('New posts are saved!');
                process.exit();
            })
            .catch((error) => console.log(error.message));
    })
    .catch(() => console.log('Collection does not exist!'));