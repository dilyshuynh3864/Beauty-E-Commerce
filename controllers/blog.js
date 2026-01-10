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

        // Build query for filtering posts - exclude deleted and draft posts
        // Handle old posts that don't have status/isDeleted fields (treat as published/not deleted)
        let query = {
            $or: [
                { authorId: author.username },
                { authorId: author.id }
            ],
            $and: [
                { $or: [{ isDeleted: { $ne: true } }, { isDeleted: { $exists: false } }] },
                { $or: [{ status: 'published' }, { status: { $exists: false } }] }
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

        // Find the post (exclude deleted and draft posts for non-admins)
        // Handle old posts that don't have status/isDeleted fields (treat as published/not deleted)
        const isUserAdmin = isAdmin(req);
        let query = { postId };
        
        if (!isUserAdmin) {
            query.$and = [
                { $or: [{ isDeleted: { $ne: true } }, { isDeleted: { $exists: false } }] },
                { $or: [{ status: 'published' }, { status: { $exists: false } }] }
            ];
        }

        const post = await BlogPost.findOne(query);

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

        // Fetch related posts (same category, excluding current post, max 3)
        let relatedPosts = [];
        try {
            relatedPosts = await BlogPost.find({
                postId: { $ne: postId },
                category: post.category,
                $and: [
                    { $or: [{ isDeleted: { $ne: true } }, { isDeleted: { $exists: false } }] },
                    { $or: [{ status: 'published' }, { status: { $exists: false } }] }
                ]
            })
            .sort({ createdAt: -1 })
            .limit(3)
            .select('postId title category featuredImage createdAt summary');
            
            console.log(`✅ Found ${relatedPosts.length} related posts in category: ${post.category}`);
        } catch (relatedError) {
            console.error('⚠️ Error fetching related posts:', relatedError);
            // Continue without related posts
        }

        console.log(`✅ Retrieved blog post ${postId} with ${enrichedComments.length} comments`);

        res.render("blog-content", {
            post: enrichedPost,
            user: req.session?.user || null,
            currentCommentSort: commentSort,
            relatedPosts: relatedPosts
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

        // Authorization check - only the comment owner can edit
        // Admins are NOT allowed to edit comments (only delete)
        const currentUserId = String(req.session.user.id);
        const isUserAdmin = req.session.user.isAdmin === true;
        
        if (isUserAdmin) {
            return res.status(403).render("error", { message: "Admins can only delete comments, not edit them" });
        }
        
        if (String(comment.userId) !== currentUserId) {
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
        const currentUserId = String(req.session.user.id);
        if (String(comment.userId) !== currentUserId && !req.session.user.isAdmin) {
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

// Helper: Sanitize HTML to prevent XSS
function sanitizeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Helper: Validate image URL
function isValidImageUrl(url) {
    if (!url) return true; // Empty is OK, will use default
    try {
        const parsed = new URL(url);
        return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
        return false;
    }
}

// Helper: Validate input lengths
function validatePostInput(title, body, summary, category) {
    const errors = [];
    
    if (!title || title.trim().length === 0) {
        errors.push('Title is required');
    } else if (title.length > 200) {
        errors.push('Title must be 200 characters or less');
    }
    
    if (!body || body.trim().length === 0) {
        errors.push('Body content is required');
    } else if (body.length > 50000) {
        errors.push('Body content must be 50,000 characters or less');
    }
    
    if (summary && summary.length > 500) {
        errors.push('Summary must be 500 characters or less');
    }
    
    const validCategories = ['makeup', 'skincare', 'bodycare', 'haircare'];
    if (!category || !validCategories.includes(category.toLowerCase())) {
        errors.push('Please select a valid category');
    }
    
    return errors;
}

/**
 * GET /admin/blog
 * Admin dashboard for managing blog posts
 * Shows all posts from all admins with filtering and pagination
 */
exports.getAdminDashboard = async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).redirect('/login');
        }

        const adminId = req.session?.user?.id;
        const adminUserId = req.session?.user?.userId;

        // Get query parameters
        const { 
            page = 1, 
            limit = 10, 
            filter = 'all', // 'all', 'mine', 'others'
            status = 'all', // 'all', 'published', 'draft'
            category = 'all',
            search = '',
            showDeleted = 'false'
        } = req.query;

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;

        // Find current admin in database
        const admin = await Admin.findOne({
            $or: [
                { id: adminUserId },
                { username: adminId }
            ]
        });

        if (!admin) {
            return res.status(403).render("error", { message: "Admin profile not found" });
        }

        // Build query for posts
        let query = {};
        
        // Filter by deletion status - handle old posts without isDeleted field
        if (showDeleted !== 'true') {
            query.$or = [{ isDeleted: { $ne: true } }, { isDeleted: { $exists: false } }];
        }

        // Filter by ownership
        if (filter === 'mine') {
            query.$or = [
                { authorId: adminId },
                { authorId: admin.username }
            ];
        } else if (filter === 'others') {
            query.$and = [
                { authorId: { $ne: adminId } },
                { authorId: { $ne: admin.username } }
            ];
        }

        // Filter by status
        if (status !== 'all') {
            query.status = status;
        }

        // Filter by category
        if (category !== 'all') {
            query.category = category.toLowerCase();
        }

        // Search by title
        if (search && search.trim()) {
            query.title = { $regex: search.trim(), $options: 'i' };
        }

        // Get total count for pagination
        const totalPosts = await BlogPost.countDocuments(query);
        const totalPages = Math.ceil(totalPosts / limitNum);

        // Get posts with pagination (newest first)
        const posts = await BlogPost.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum);

        // Get all admins for author lookup
        const allAdmins = await Admin.find({});
        const adminMap = {};
        allAdmins.forEach(a => {
            adminMap[a.id] = a;
            adminMap[a.username] = a;
        });

        // Enrich posts with author data
        const enrichedPosts = posts.map(post => {
            const postObj = post.toObject ? post.toObject() : post;
            const author = adminMap[post.authorId];
            return {
                ...postObj,
                authorName: author ? author.name : "Unknown Author",
                authorUsername: author ? author.username : post.authorId,
                isOwner: post.authorId === adminId || post.authorId === admin.username,
                likeCount: post.likes ? post.likes.length : 0,
                commentCount: post.comments ? post.comments.length : 0
            };
        });

        // Get statistics - handle old posts that may not have status/isDeleted fields
        const stats = {
            totalPosts: await BlogPost.countDocuments({ 
                $or: [{ isDeleted: { $ne: true } }, { isDeleted: { $exists: false } }] 
            }),
            publishedPosts: await BlogPost.countDocuments({ 
                $and: [
                    { $or: [{ isDeleted: { $ne: true } }, { isDeleted: { $exists: false } }] },
                    { $or: [{ status: 'published' }, { status: { $exists: false } }] }
                ]
            }),
            draftPosts: await BlogPost.countDocuments({ 
                $and: [
                    { $or: [{ isDeleted: { $ne: true } }, { isDeleted: { $exists: false } }] },
                    { status: 'draft' }
                ]
            }),
            deletedPosts: await BlogPost.countDocuments({ isDeleted: true }),
            myPosts: await BlogPost.countDocuments({ 
                $and: [
                    { $or: [{ isDeleted: { $ne: true } }, { isDeleted: { $exists: false } }] },
                    { $or: [{ authorId: adminId }, { authorId: admin.username }] }
                ]
            })
        };

        console.log(`✅ Admin dashboard loaded with ${enrichedPosts.length} posts (page ${pageNum}/${totalPages})`);

        res.render("admin-blog", {
            posts: enrichedPosts,
            admin,
            adminId,
            adminName: admin.name,
            user: req.session?.user || null,
            allAdmins: allAdmins,
            pagination: {
                current: pageNum,
                total: totalPages,
                limit: limitNum,
                totalPosts,
                hasNext: pageNum < totalPages,
                hasPrev: pageNum > 1
            },
            filters: {
                filter,
                status,
                category,
                search,
                showDeleted
            },
            stats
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
 * Supports both URL and file upload for featured image
 */
exports.createBlogPost = async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can create blog posts" });
        }

        const { title, body, category, featuredImage, summary, status = 'published' } = req.body;

        // Validate input
        const validationErrors = validatePostInput(title, body, summary, category);
        if (validationErrors.length > 0) {
            return res.status(400).json({ error: validationErrors.join(', ') });
        }

        // Determine featured image - prioritize uploaded file over URL
        let finalFeaturedImage = '/images/default-blog.png';
        
        if (req.file) {
            // File was uploaded
            finalFeaturedImage = '/uploads/blog/' + req.file.filename;
            console.log(`📷 Image uploaded: ${finalFeaturedImage}`);
        } else if (featuredImage && featuredImage.trim()) {
            // URL provided - validate it
            if (!isValidImageUrl(featuredImage)) {
                return res.status(400).json({ error: "Invalid image URL. Must be a valid http or https URL." });
            }
            finalFeaturedImage = featuredImage;
        }

        // Validate status
        const validStatuses = ['draft', 'published'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: "Invalid status. Use 'draft' or 'published'." });
        }

        const adminId = req.session?.user?.id;
        if (!adminId) {
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        // Sanitize inputs
        const newPost = new BlogPost({
            postId: `BLOG${Date.now()}`,
            authorId: adminId,
            category: category.toLowerCase(),
            title: title.trim(),
            summary: summary ? summary.trim() : title.trim().substring(0, 200),
            body: body.trim(),
            featuredImage: finalFeaturedImage,
            status: status,
            createdAt: new Date(),
            updatedAt: new Date(),
            isDeleted: false
        });

        await newPost.save();

        console.log(`✅ Blog post ${newPost.postId} created by admin ${adminId} (status: ${status})`);

        res.status(201).json({
            success: true,
            message: status === 'draft' ? "Blog post saved as draft" : "Blog post published successfully",
            postId: newPost.postId,
            status: newPost.status
        });

    } catch (error) {
        console.error('❌ Error creating blog post:', error);
        res.status(500).json({ error: "Failed to create blog post" });
    }
};

/**
 * PUT /api/blog-posts/:postId
 * Updates an existing blog post
 * Supports both URL and file upload for featured image
 */
exports.updateBlogPost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { title, body, category, featuredImage, summary, status } = req.body;

        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can edit blog posts" });
        }

        const adminId = req.session?.user?.id;
        if (!adminId) {
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        const post = await BlogPost.findOne({ postId, isDeleted: { $ne: true } });
        if (!post) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        // Check ownership - admins can only edit their own posts
        if (post.authorId !== adminId) {
            return res.status(403).json({ error: "You can only edit your own blog posts" });
        }

        // Validate input
        const validationErrors = validatePostInput(title, body, summary, category);
        if (validationErrors.length > 0) {
            return res.status(400).json({ error: validationErrors.join(', ') });
        }

        // Determine featured image - prioritize uploaded file over URL
        let finalFeaturedImage = post.featuredImage; // Keep existing by default
        
        if (req.file) {
            // File was uploaded
            finalFeaturedImage = '/uploads/blog/' + req.file.filename;
            console.log(`📷 Image uploaded: ${finalFeaturedImage}`);
        } else if (featuredImage && featuredImage.trim()) {
            // URL provided - validate it
            if (!isValidImageUrl(featuredImage)) {
                return res.status(400).json({ error: "Invalid image URL. Must be a valid http or https URL." });
            }
            finalFeaturedImage = featuredImage;
        }

        // Validate status if provided
        if (status) {
            const validStatuses = ['draft', 'published'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ error: "Invalid status. Use 'draft' or 'published'." });
            }
        }

        // Update using MongoDB updateOne
        const updateData = {
            title: title.trim(),
            body: body.trim(),
            category: category.toLowerCase(),
            summary: summary ? summary.trim() : title.trim().substring(0, 200),
            featuredImage: finalFeaturedImage,
            updatedAt: new Date()
        };

        // Only update status if provided
        if (status) {
            updateData.status = status;
        }

        await BlogPost.updateOne(
            { postId },
            { $set: updateData }
        );

        console.log(`✅ Blog post ${postId} updated by admin ${adminId}`);

        res.json({
            success: true,
            message: status === 'draft' ? "Blog post saved as draft" : "Blog post updated successfully"
        });

    } catch (error) {
        console.error('❌ Error updating blog post:', error);
        res.status(500).json({ error: "Failed to update blog post" });
    }
};

/**
 * DELETE /api/blog-posts/:postId
 * Soft deletes a blog post (sets isDeleted flag)
 * Demonstrates: Soft delete pattern
 */
exports.deleteBlogPost = async (req, res) => {
    try {
        const { postId } = req.params;
        const { permanent = false } = req.body; // Option for permanent delete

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

        // Check ownership - admins can only delete their own posts
        if (post.authorId !== adminId) {
            return res.status(403).json({ error: "You can only delete your own blog posts" });
        }

        if (permanent) {
            // Permanent delete - completely remove from database
            await BlogPost.deleteOne({ postId });
            console.log(`✅ Blog post ${postId} permanently deleted by admin ${adminId}`);
            
            res.json({
                success: true,
                message: "Blog post permanently deleted"
            });
        } else {
            // Soft delete - just mark as deleted
            await BlogPost.updateOne(
                { postId },
                { 
                    $set: { 
                        isDeleted: true,
                        deletedAt: new Date()
                    } 
                }
            );

            console.log(`✅ Blog post ${postId} soft-deleted by admin ${adminId}`);

            res.json({
                success: true,
                message: "Blog post moved to trash"
            });
        }

    } catch (error) {
        console.error('❌ Error deleting blog post:', error);
        res.status(500).json({ error: "Failed to delete blog post" });
    }
};

/**
 * PUT /api/blog-posts/:postId/restore
 * Restores a soft-deleted blog post
 */
exports.restoreBlogPost = async (req, res) => {
    try {
        const { postId } = req.params;

        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can restore blog posts" });
        }

        const adminId = req.session?.user?.id;
        if (!adminId) {
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        const post = await BlogPost.findOne({ postId, isDeleted: true });
        if (!post) {
            return res.status(404).json({ error: "Deleted blog post not found" });
        }

        // Check ownership
        if (post.authorId !== adminId) {
            return res.status(403).json({ error: "You can only restore your own blog posts" });
        }

        // Restore the post
        await BlogPost.updateOne(
            { postId },
            { 
                $set: { 
                    isDeleted: false,
                    deletedAt: null
                } 
            }
        );

        console.log(`✅ Blog post ${postId} restored by admin ${adminId}`);

        res.json({
            success: true,
            message: "Blog post restored successfully"
        });

    } catch (error) {
        console.error('❌ Error restoring blog post:', error);
        res.status(500).json({ error: "Failed to restore blog post" });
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
 * Requires: User must be logged in
 */
exports.voteComment = async (req, res) => {
    try {
        const { postId, commentId } = req.params;
        const { voteType } = req.body; // 'up' or 'down'

        console.log(`Vote request: postId=${postId}, commentId=${commentId}, voteType=${voteType}`);

        // Check if user is logged in - required for voting
        if (!req.session || !req.session.user) {
            return res.status(401).json({ error: "You must be logged in to vote on comments", requiresLogin: true });
        }

        if (!voteType || !['up', 'down'].includes(voteType)) {
            return res.status(400).json({ error: "Invalid vote type. Use 'up' or 'down'" });
        }

        // Get user ID (must be logged in)
        const userId = req.session.user.id;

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