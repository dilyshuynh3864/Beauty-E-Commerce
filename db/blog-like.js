const { mongoose } = require('./mongoose');

const blogLikeSchema = new mongoose.Schema({
    postId: { type: String, required: true, unique: true },
    likes: [{ type: String }] // Array of user IDs who liked the post
});

const BlogLike = mongoose.model('BlogLike', blogLikeSchema);
module.exports = BlogLike;
