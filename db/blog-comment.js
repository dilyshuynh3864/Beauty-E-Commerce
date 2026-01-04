const { mongoose } = require('./mongoose');

const blogCommentSchema = new mongoose.Schema({
    commentId: { type: String, required: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    text: { type: String, required: true },
    timestamp: { type: Date, default: Date.now }
});

const blogCommentsSchema = new mongoose.Schema({
    postId: { type: String, required: true, unique: true },
    comments: [blogCommentSchema]
});

const BlogComment = mongoose.model('BlogComment', blogCommentsSchema);
module.exports = BlogComment;
