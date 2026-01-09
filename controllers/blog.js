/**
 * Blog Controller - MongoDB Implementation
 * 
 * Database Relationships:
 * - One-to-Many: Admin → BlogPosts (one admin can have many blog posts)
 * - Embedded: BlogPost contains comments and likes arrays
 */

const Admin = require('../db/admin');
const BlogPost = require('../db/blog-post');

// Helper function to get user data for comments
async function enrichCommentWithUserData(comment) {
    // For now, use the userName stored in the comment
    return {
        ...comment.toObject ? comment.toObject() : comment,
        userName: comment.userName || "Anonymous"
    };
}

/**
 * Helper function to enrich a post with author details and related data
 * Demonstrates One-to-Many relationship (Admin → Posts)
 */
async function enrichPostWithAuthorData(post) {
    // One-to-Many: Find the admin/author for this post
    const author = await Admin.findOne({
        $or: [
            { id: post.authorId },
            { username: post.authorId }
        ]
    });

    // Get embedded comments and likes from the post
    const comments = post.comments || [];
    const likeCount = post.likes ? post.likes.length : 0;

    // Enrich comments with user data
    const enrichedComments = await Promise.all(
        comments.map(comment => enrichCommentWithUserData(comment))
    );

    return {
        ...post.toObject ? post.toObject() : post,
        authorName: author ? author.name : "Unknown Author",
        comments: enrichedComments,
        likeCount: likeCount
    };
}

/**
 * GET /blog-profiles
 * Retrieves all admins/authors from database
 * Demonstrates: Raw data retrieval from MongoDB
 */
exports.getBlogProfiles = async (req, res) => {
    try {
        // Query: Retrieve all admin documents
        const authors = await Admin.find({});
        
        console.log(`✅ Retrieved ${authors.length} blog authors from MongoDB`);
        res.render("blog-profiles", { authors });
    } catch (error) {
        console.error('❌ Error fetching blog profiles:', error);
        res.status(500).render("error", { message: "Error loading blog profiles" });
    }
};

/**
 * GET /blog-page/:authorId
 * Retrieves posts by a specific author with filtering and sorting
 * Demonstrates: One-to-Many relationship, filtering, and sorting
 * 
 * Query Parameters:
 * - sort: 'newest' | 'oldest' | 'title' (sorting)
 * - search: string (filtering by title)
 * - category: string (filtering by category)
 */
exports.getBlogPage = async (req, res) => {
    try {
        const { authorId } = req.params;
        const { sort = 'newest', search, category } = req.query;

        // One-to-Many: Find author by id or username
        const author = await Admin.findOne({
            $or: [
                { id: authorId },
                { username: authorId }
            ]
        });

        if (!author) {
            return res.status(404).render("error", { message: "Author not found" });
        }

        // Build query for filtering posts
        let query = {
            $or: [
                { authorId: author.username },
                { authorId: author.id }
            ]
        };

        // Filter by search term (title contains search string)
        if (search && search.trim()) {
            query.title = { $regex: search.trim(), $options: 'i' };
        }

        // Filter by category
        if (category && category.trim()) {
            query.category = category.trim().toLowerCase();
        }

        // Build sort options
        let sortOptions = {};
        switch (sort) {
            case 'oldest':
                sortOptions = { createdAt: 1 };
                break;
            case 'title':
                sortOptions = { title: 1 };
                break;
            case 'newest':
            default:
                sortOptions = { createdAt: -1 };
                break;
        }

        // Query with filtering and sorting
        const authorPosts = await BlogPost.find(query).sort(sortOptions);

        console.log(`✅ Retrieved ${authorPosts.length} posts for author ${author.username} (sort: ${sort})`);

        // Enrich all posts with author and comment data
        const enrichedPosts = await Promise.all(
            authorPosts.map(post => enrichPostWithAuthorData(post))
        );

        res.render("blog-page", {
            posts: enrichedPosts,
            author,
            authorId,
            currentSort: sort,
            currentSearch: search || '',
            currentCategory: category || ''
        });
    } catch (error) {
        console.error('❌ Error fetching blog page:', error);
        res.status(500).render("error", { message: "Error loading blog posts" });
    }
};

/**
 * GET /blog-content/:postId
 * Retrieves a single blog post with all related data
 * Demonstrates: One-to-One (likes) and One-to-Many (comments) relationships
 * 
 * Query Parameters for comments:
 * - commentSort: 'newest' | 'oldest' (sorting comments)
 */
exports.getBlogContent = async (req, res) => {
    try {
        const { postId } = req.params;
        const { commentSort = 'newest' } = req.query;

        // Find the post
        const post = await BlogPost.findOne({ postId });

        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        // One-to-Many: Find the author
        const author = await Admin.findOne({
            $or: [
                { id: post.authorId },
                { username: post.authorId }
            ]
        });

        // Get embedded comments from the post
        let comments = post.comments || [];

        // Sort comments based on user preference
        if (comments.length > 0) {
            comments = [...comments].sort((a, b) => {
                const dateA = new Date(a.timestamp);
                const dateB = new Date(b.timestamp);
                return commentSort === 'oldest' ? dateA - dateB : dateB - dateA;
            });
        }

        // Get embedded likes count
        const likeCount = post.likes ? post.likes.length : 0;

        // Enrich comments with user data
        const enrichedComments = await Promise.all(
            comments.map(comment => enrichCommentWithUserData(comment))
        );

        const enrichedPost = {
            ...post.toObject(),
            authorName: author ? author.name : "Unknown Author",
            comments: enrichedComments,
            likeCount
        };

        console.log(`✅ Retrieved blog post ${postId} with ${enrichedComments.length} comments`);

        res.render("blog-content", {
            post: enrichedPost,
            user: req.session?.user || null,
            currentCommentSort: commentSort
        });
    } catch (error) {
        console.error('❌ Error fetching blog content:', error);
        res.status(500).render("error", { message: "Error loading blog post" });
    }
};

/**
 * POST /blog-content/:postId/comment
 * Adds a comment to a blog post
 * Demonstrates: Creating data in One-to-Many relationship
 */
exports.addComment = async (req, res) => {
    try {
        const { postId } = req.params;
        const { commentText } = req.body;

        // Validate comment text
        if (!commentText || commentText.trim().length === 0) {
            return res.redirect(`/blog-content/${postId}?error=Comment+cannot+be+empty`);
        }

        // Check if the blog post exists
        const post = await BlogPost.findOne({ postId });
        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        // Use guest user if not logged in, otherwise use session user
        let userId = "guest";
        let userName = "Guest";
        if (req.session && req.session.user) {
            userId = req.session.user.id;
            userName = req.session.user.username;
        }

        // Create new comment
        const newComment = {
            commentId: `COM${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            userId,
            userName,
            text: commentText.trim(),
            timestamp: new Date()
        };

        // Add comment using atomic $push operation for reliable database save
        const result = await BlogPost.updateOne(
            { postId },
            { $push: { comments: newComment } }
        );

        if (result.modifiedCount === 0) {
            console.error(`❌ Failed to add comment to post ${postId}`);
            return res.status(500).render("error", { message: "Failed to save comment" });
        }

        console.log(`✅ Comment added to post ${postId} by user ${userName}`);
        res.redirect(`/blog-content/${postId}`);

    } catch (error) {
        console.error('❌ Error adding comment:', error);
        res.status(500).render("error", {
            message: "An error occurred while posting your comment.",
            error: error.message
        });
    }
};

/**
 * POST /blog-content/:postId/comment/:commentId/edit
 * Edits an existing comment
 */
exports.editComment = async (req, res) => {
    try {
        const { postId, commentId } = req.params;
        const { commentText } = req.body;

        if (!req.session || !req.session.user) {
            return res.status(401).redirect(`/login?redirect=/blog-content/${postId}`);
        }

        if (!commentText || commentText.trim().length === 0) {
            return res.redirect(`/blog-content/${postId}?error=Comment+cannot+be+empty`);
        }

        const post = await BlogPost.findOne({ postId });
        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        const comment = post.comments.find(c => c.commentId === commentId);
        if (!comment) {
            return res.status(404).render("error", { message: "Comment not found" });
        }

        // Authorization check
        const currentUserId = req.session.user.id;
        if (comment.userId !== currentUserId && !req.session.user.isAdmin) {
            return res.status(403).render("error", { message: "You can only edit your own comments" });
        }

        // Update comment using MongoDB update
        await BlogPost.updateOne(
            { postId, "comments.commentId": commentId },
            {
                $set: {
                    "comments.$.text": commentText.trim(),
                    "comments.$.timestamp": new Date()
                }
            }
        );

        console.log(`✅ Comment ${commentId} edited`);
        res.redirect(`/blog-content/${postId}`);

    } catch (error) {
        console.error('❌ Error editing comment:', error);
        res.status(500).render("error", {
            message: "An error occurred while editing your comment.",
            error: error.message
        });
    }
};

/**
 * POST /blog-content/:postId/comment/:commentId/delete
 * Deletes a comment
 */
exports.deleteComment = async (req, res) => {
    try {
        const { postId, commentId } = req.params;

        if (!req.session || !req.session.user) {
            return res.status(401).redirect(`/login?redirect=/blog-content/${postId}`);
        }

        const post = await BlogPost.findOne({ postId });
        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        const comment = post.comments.find(c => c.commentId === commentId);
        if (!comment) {
            return res.status(404).render("error", { message: "Comment not found" });
        }

        // Authorization check
        const currentUserId = req.session.user.id;
        if (comment.userId !== currentUserId && !req.session.user.isAdmin) {
            return res.status(403).render("error", { message: "You can only delete your own comments" });
        }

        // Remove comment using MongoDB $pull operator
        await BlogPost.updateOne(
            { postId },
            { $pull: { comments: { commentId } } }
        );

        console.log(`✅ Comment ${commentId} deleted`);
        res.redirect(`/blog-content/${postId}`);

    } catch (error) {
        console.error('❌ Error deleting comment:', error);
        res.status(500).render("error", {
            message: "An error occurred while deleting your comment.",
            error: error.message
        });
    }
};

// Helper: Check if user is admin
function isAdmin(req) {
    return req.session && req.session.user && req.session.user.isAdmin === true;
}

/**
 * GET /admin/blog
 * Admin dashboard for managing blog posts
 * Demonstrates: Filtering posts by admin (One-to-Many relationship)
 */
exports.getAdminDashboard = async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).redirect('/login');
        }

        const adminId = req.session?.user?.id;
        const adminUserId = req.session?.user?.userId;

        // Find admin in database
        const admin = await Admin.findOne({
            $or: [
                { id: adminUserId },
                { username: adminId }
            ]
        });

        if (!admin) {
            return res.status(403).render("error", { message: "Admin profile not found" });
        }

        // Get all posts by this admin with sorting (newest first)
        const adminPosts = await BlogPost.find({
            $or: [
                { authorId: adminId },
                { authorId: admin.username }
            ]
        }).sort({ createdAt: -1 });

        // Enrich posts with author data
        const enrichedPosts = await Promise.all(
            adminPosts.map(post => enrichPostWithAuthorData(post))
        );

        console.log(`✅ Admin dashboard loaded with ${enrichedPosts.length} posts`);

        res.render("admin-blog", {
            posts: enrichedPosts,
            admin,
            adminId,
            adminName: admin.name,
            user: req.session?.user || null
        });
    } catch (error) {
        console.error('❌ Error loading admin dashboard:', error);
        res.status(500).render("error", { message: "Error loading admin dashboard" });
    }
};

/**
 * POST /api/blog-posts
 * Creates a new blog post
 * Demonstrates: Creating data with relationship to Admin
 */
exports.createBlogPost = async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can create blog posts" });
        }

        const { title, body, category, featuredImage, summary } = req.body;

        if (!title || !body || !category) {
            return res.status(400).json({ error: "Title, body, and category are required" });
        }

        const adminId = req.session?.user?.id;
        if (!adminId) {
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        const newPost = new BlogPost({
            postId: `BLOG${Date.now()}`,
            authorId: adminId,
            category,
            title: title.trim(),
            summary: summary ? summary.trim() : title.trim(),
            body: body.trim(),
            featuredImage: featuredImage || '/images/default-blog.png',
            createdAt: new Date(),
            updatedAt: new Date()
        });

        await newPost.save();

        console.log(`✅ Blog post ${newPost.postId} created by admin ${adminId}`);

        res.status(201).json({
            success: true,
            message: "Blog post created successfully",
            postId: newPost.postId
        });

    } catch (error) {
        console.error('❌ Error creating blog post:', error);
        res.status(500).json({ error: "Failed to create blog post" });
    }
};

/**
 * PUT /api/blog-posts/:postId
 * Updates an existing blog post
 */
exports.updateBlogPost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { title, body, category, featuredImage, summary } = req.body;

        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can edit blog posts" });
        }

        const adminId = req.session?.user?.id;
        if (!adminId) {
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        const post = await BlogPost.findOne({ postId });
        if (!post) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        if (post.authorId !== adminId) {
            return res.status(403).json({ error: "You can only edit your own blog posts" });
        }

        if (!title || !body || !category) {
            return res.status(400).json({ error: "Title, body, and category are required" });
        }

        // Update using MongoDB updateOne
        await BlogPost.updateOne(
            { postId },
            {
                $set: {
                    title: title.trim(),
                    body: body.trim(),
                    category,
                    summary: summary ? summary.trim() : title.trim(),
                    featuredImage: featuredImage || post.featuredImage,
                    updatedAt: new Date()
                }
            }
        );

        console.log(`✅ Blog post ${postId} updated by admin ${adminId}`);

        res.json({
            success: true,
            message: "Blog post updated successfully"
        });

    } catch (error) {
        console.error('❌ Error updating blog post:', error);
        res.status(500).json({ error: "Failed to update blog post" });
    }
};

/**
 * DELETE /api/blog-posts/:postId
 * Deletes a blog post and its associated comments and likes
 * Demonstrates: Cascading delete across related collections
 */
exports.deleteBlogPost = async (req, res) => {
    try {
        const { postId } = req.params;

        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can delete blog posts" });
        }

        const adminId = req.session?.user?.id;
        if (!adminId) {
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        const post = await BlogPost.findOne({ postId });
        if (!post) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        if (post.authorId !== adminId) {
            return res.status(403).json({ error: "You can only delete your own blog posts" });
        }

        // Delete the post (comments and likes are embedded, so they're deleted with the post)
        await BlogPost.deleteOne({ postId });

        console.log(`✅ Blog post ${postId} and related data deleted by admin ${adminId}`);

        res.json({
            success: true,
            message: "Blog post deleted successfully"
        });

    } catch (error) {
        console.error('❌ Error deleting blog post:', error);
        res.status(500).json({ error: "Failed to delete blog post" });
    }
};

/**
 * POST /api/blog-posts/:postId/like
 * Toggles like on a post
 * Demonstrates: Embedded likes array in BlogPost
 */
exports.toggleLike = async (req, res) => {
    try {
        const { postId } = req.params;

        // Check if post exists first
        const postExists = await BlogPost.findOne({ postId });
        if (!postExists) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        // Get user ID (anonymous if not logged in)
        const userId = req.session && req.session.user ? req.session.user.id : `anon-${req.ip}`;

        // Check if user already liked this post
        const alreadyLiked = postExists.likes && postExists.likes.includes(userId);

        if (alreadyLiked) {
            // Remove like using atomic $pull operation
            const result = await BlogPost.findOneAndUpdate(
                { postId },
                { $pull: { likes: userId } },
                { new: true } // Return updated document
            );
            
            if (!result) {
                return res.status(500).json({ error: "Failed to remove like" });
            }
            
            console.log(`✅ Like removed from post ${postId} by user ${userId}`);
            return res.json({
                success: true,
                liked: false,
                likeCount: result.likes ? result.likes.length : 0
            });
        } else {
            // Add like using atomic $addToSet operation (prevents duplicates)
            const result = await BlogPost.findOneAndUpdate(
                { postId },
                { $addToSet: { likes: userId } },
                { new: true } // Return updated document
            );
            
            if (!result) {
                return res.status(500).json({ error: "Failed to add like" });
            }
            
            console.log(`✅ Like added to post ${postId} by user ${userId}`);
            return res.json({
                success: true,
                liked: true,
                likeCount: result.likes ? result.likes.length : 0
            });
        }

    } catch (error) {
        console.error('❌ Error toggling like:', error);
        res.status(500).json({ error: "Failed to toggle like" });
    }
};

/**
 * GET /api/blog-posts/:postId/like-status
 * Gets like status for a post
 */
exports.getLikeStatus = async (req, res) => {
    try {
        const { postId } = req.params;

        const post = await BlogPost.findOne({ postId });
        if (!post) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        const likesArray = post.likes || [];
        
        const userId = req.session && req.session.user ? req.session.user.id : `anon-${req.ip}`;
        const isLiked = likesArray.includes(userId);

        res.json({
            postId,
            likeCount: likesArray.length,
            isLiked
        });

    } catch (error) {
        console.error('❌ Error getting like status:', error);
        res.status(500).json({ error: "Failed to get like status" });
    }
};

/**
 * GET /sitemap
 * Renders the sitemap page
 */
exports.getSiteMap = (req, res) => {
    res.render("sitemap");
};

/**
 * API: Search blog posts
 * GET /api/blog-posts/search?q=searchterm&category=makeup&sort=newest
 * Demonstrates: Complex filtering and sorting query
 */
exports.searchBlogPosts = async (req, res) => {
    try {
        const { q, category, sort = 'newest', authorId } = req.query;

        let query = {};

        // Filter by search term
        if (q && q.trim()) {
            query.$or = [
                { title: { $regex: q.trim(), $options: 'i' } },
                { summary: { $regex: q.trim(), $options: 'i' } },
                { body: { $regex: q.trim(), $options: 'i' } }
            ];
        }

        // Filter by category
        if (category && category.trim()) {
            query.category = category.trim().toLowerCase();
        }

        // Filter by author
        if (authorId && authorId.trim()) {
            query.authorId = authorId.trim();
        }

        // Build sort options
        let sortOptions = {};
        switch (sort) {
            case 'oldest':
                sortOptions = { createdAt: 1 };
                break;
            case 'title':
                sortOptions = { title: 1 };
                break;
            case 'newest':
            default:
                sortOptions = { createdAt: -1 };
                break;
        }

        const posts = await BlogPost.find(query).sort(sortOptions);

        // Enrich with author data
        const enrichedPosts = await Promise.all(
            posts.map(post => enrichPostWithAuthorData(post))
        );

        console.log(`✅ Search returned ${enrichedPosts.length} posts`);

        res.json({
            success: true,
            count: enrichedPosts.length,
            posts: enrichedPosts
        });

    } catch (error) {
        console.error('❌ Error searching blog posts:', error);
        res.status(500).json({ error: "Failed to search blog posts" });
    }
};

/**
 * POST /api/blog-posts/:postId/comment/:commentId/vote
 * Vote (upvote/downvote) on a comment
 * Demonstrates: Embedded vote arrays in comment subdocument
 */
exports.voteComment = async (req, res) => {
    try {
        const { postId, commentId } = req.params;
        const { voteType } = req.body; // 'up' or 'down'

        console.log(`Vote request: postId=${postId}, commentId=${commentId}, voteType=${voteType}`);

        if (!voteType || !['up', 'down'].includes(voteType)) {
            return res.status(400).json({ error: "Invalid vote type. Use 'up' or 'down'" });
        }

        // Get user ID (anonymous if not logged in)
        const userId = req.session && req.session.user ? req.session.user.id : `anon-${req.ip}`;

        // Find the post
        const post = await BlogPost.findOne({ postId });
        if (!post) {
            console.log(`Post not found: ${postId}`);
            return res.status(404).json({ error: "Blog post not found" });
        }

        // Find the comment
        const commentIndex = post.comments.findIndex(c => c.commentId === commentId);
        if (commentIndex === -1) {
            console.log(`Comment not found: ${commentId}`);
            return res.status(404).json({ error: "Comment not found" });
        }

        // Get comment and ensure arrays exist
        let upvotes = Array.isArray(post.comments[commentIndex].upvotes) 
            ? [...post.comments[commentIndex].upvotes] 
            : [];
        let downvotes = Array.isArray(post.comments[commentIndex].downvotes) 
            ? [...post.comments[commentIndex].downvotes] 
            : [];

        const hasUpvoted = upvotes.includes(userId);
        const hasDownvoted = downvotes.includes(userId);

        if (voteType === 'up') {
            if (hasUpvoted) {
                // Remove upvote (toggle off)
                upvotes = upvotes.filter(id => id !== userId);
            } else {
                // Add upvote and remove downvote if exists
                upvotes.push(userId);
                downvotes = downvotes.filter(id => id !== userId);
            }
        } else { // voteType === 'down'
            if (hasDownvoted) {
                // Remove downvote (toggle off)
                downvotes = downvotes.filter(id => id !== userId);
            } else {
                // Add downvote and remove upvote if exists
                downvotes.push(userId);
                upvotes = upvotes.filter(id => id !== userId);
            }
        }

        // Update the comment using MongoDB atomic update
        await BlogPost.updateOne(
            { postId, "comments.commentId": commentId },
            {
                $set: {
                    "comments.$.upvotes": upvotes,
                    "comments.$.downvotes": downvotes
                }
            }
        );

        console.log(`✅ Vote ${voteType} on comment ${commentId} by user ${userId}`);

        res.json({
            success: true,
            upvotes: upvotes.length,
            downvotes: downvotes.length,
            hasUpvoted: upvotes.includes(userId),
            hasDownvoted: downvotes.includes(userId)
        });

    } catch (error) {
        console.error('❌ Error voting on comment:', error);
        res.status(500).json({ error: "Failed to vote on comment" });
    }
};

/**
 * POST /blog-content/:postId/comment/:parentCommentId/reply
 * Add a reply to an existing comment
 * Demonstrates: Nested comments with parent reference
 */
exports.addReply = async (req, res) => {
    try {
        const { postId, parentCommentId } = req.params;
        const { commentText } = req.body;

        console.log(`Reply request: postId=${postId}, parentCommentId=${parentCommentId}, body=`, req.body);

        // Check if user is logged in
        if (!req.session || !req.session.user) {
            console.log('Reply rejected: User not logged in');
            return res.status(401).json({ error: "You must be logged in to reply" });
        }

        // Validate comment text
        if (!commentText || commentText.trim().length === 0) {
            console.log('Reply rejected: Empty comment text');
            return res.status(400).json({ error: "Reply cannot be empty" });
        }

        // Check if the blog post exists
        const post = await BlogPost.findOne({ postId });
        if (!post) {
            console.log(`Reply rejected: Post not found ${postId}`);
            return res.status(404).json({ error: "Blog post not found" });
        }

        // Check if the parent comment exists
        const parentComment = post.comments.find(c => c.commentId === parentCommentId);
        if (!parentComment) {
            console.log(`Reply rejected: Parent comment not found ${parentCommentId}`);
            return res.status(404).json({ error: "Parent comment not found" });
        }

        const userId = req.session.user.id;
        const userName = req.session.user.username;

        // Create new reply comment
        const newReply = {
            commentId: `REP${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            userId,
            userName,
            text: commentText.trim(),
            timestamp: new Date(),
            parentCommentId: parentCommentId,
            upvotes: [],
            downvotes: []
        };

        // Add reply to comments array
        const result = await BlogPost.updateOne(
            { postId },
            { $push: { comments: newReply } }
        );

        if (result.modifiedCount === 0) {
            console.error(`❌ Failed to add reply to post ${postId}`);
            return res.status(500).json({ error: "Failed to save reply" });
        }

        console.log(`✅ Reply added to comment ${parentCommentId} on post ${postId} by user ${userName}`);
        
        // Return the new reply for AJAX updates
        res.json({
            success: true,
            reply: {
                ...newReply,
                timeAgo: 'just now'
            }
        });

    } catch (error) {
        console.error('❌ Error adding reply:', error);
        res.status(500).json({ error: "An error occurred while posting your reply." });
    }
};

/**
 * GET /api/blog-posts/:postId/comment/:commentId/votes
 * Get vote status for a comment
 */
exports.getCommentVotes = async (req, res) => {
    try {
        const { postId, commentId } = req.params;

        const post = await BlogPost.findOne({ postId });
        if (!post) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        const comment = post.comments.find(c => c.commentId === commentId);
        if (!comment) {
            return res.status(404).json({ error: "Comment not found" });
        }

        const userId = req.session && req.session.user ? req.session.user.id : `anon-${req.ip}`;
        const upvotes = comment.upvotes || [];
        const downvotes = comment.downvotes || [];

        res.json({
            upvotes: upvotes.length,
            downvotes: downvotes.length,
            hasUpvoted: upvotes.includes(userId),
            hasDownvoted: downvotes.includes(userId)
        });

    } catch (error) {
        console.error('❌ Error getting comment votes:', error);
        res.status(500).json({ error: "Failed to get comment votes" });
    }
};