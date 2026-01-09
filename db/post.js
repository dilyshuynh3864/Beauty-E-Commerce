const { mongoose } = require('./mongoose');

// Define the comment schema
const commentSchema = new mongoose.Schema({
  comment_id: Number,
  post_id: Number,
  user_id: String,
  comment_text: String,
  timestamp: { type: Date, default: Date.now },
  parent_comment_id: Number,
  votes: {
    type: [{
      userId: { type: String, required: true },
      timestamp: { type: Date, default: Date.now }
    }],
    default: []
  },
  voteCount: { type: Number, default: 0 }
});

// Define the post schema
const postSchema = new mongoose.Schema({
  post_id: { type: Number, unique: true, required: true },
  user_id: { type: String, required: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  category: { type: String, default: 'general' },
  created_date: { type: Date, default: Date.now },
  updated_date: { type: Date, default: Date.now },
  images: [String],
  comments: [commentSchema],
  votes: {
    type: [{
      userId: { type: String, required: true },
      timestamp: { type: Date, default: Date.now }
    }],
    default: []
  },
  voteCount: { type: Number, default: 0 }
});

// Create the post model directly from individual posts
const Post = mongoose.model('Post', postSchema);
module.exports = Post;
