const { mongoose } = require('./mongoose');

const blogPostSchema = new mongoose.Schema({
    postId: { type: String, unique: true, required: true },
    authorId: { type: String, required: true },
    category: { type: String, required: true },
    title: { type: String, required: true },
    summary: { type: String },
    body: { type: String, required: true },
    featuredImage: { type: String },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

const BlogPost = mongoose.model('BlogPost', blogPostSchema);
module.exports = BlogPost;
