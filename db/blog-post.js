const { mongoose } = require('./mongoose');

// Embedded comment schema (previously in blog-comment.js)
const blogCommentSchema = new mongoose.Schema({
    commentId: { type: String, required: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    text: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    // Vote tracking for likes/dislikes
    upvotes: { type: [String], default: [] },      // Array of userIds who upvoted
    downvotes: { type: [String], default: [] },    // Array of userIds who downvoted
    // Reply support - if set, this comment is a reply to another comment
    parentCommentId: { type: String, default: null }
}, { _id: false });

const blogPostSchema = new mongoose.Schema({
    postId: { type: String, unique: true, required: true, index: true },
    authorId: { type: String, required: true, index: true },
    category: { type: String, required: true },
    title: { type: String, required: true },
    summary: { type: String },
    body: { type: String, required: true },
    featuredImage: { type: String },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
    // Embedded likes (previously in blog-like.js)
    likes: { type: [String], default: [] },
    // Embedded comments (previously in blog-comment.js)
    comments: { type: [blogCommentSchema], default: [] }
});

const BlogPost = mongoose.model('BlogPost', blogPostSchema);
module.exports = BlogPost;
