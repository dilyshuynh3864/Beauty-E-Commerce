const { mongoose } = require('./mongoose');

// Define the post schema
const postSchema = new mongoose.Schema({
  postId: Number,
  userId: Number,
  title: String,
  content: String,
  category: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  images: [String],
  comments: [
    {
      commentId: Number,
      userId: Number,
      content: String,
      createdAt: { type: Date, default: Date.now }
    }
  ]
});

// Define the post data schema
const postDataSchema = new mongoose.Schema({
  posts: {
    type: [postSchema],
    required: true,
  }
});

// Create the post data model
const Post = mongoose.model('post', postDataSchema);
module.exports = Post;

const posts = require('../data/posts.json');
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