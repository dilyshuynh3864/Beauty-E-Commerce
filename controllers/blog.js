const path = require('path');
const fs = require("fs");

// Load blog posts data
let blogPostsData = [];
let blogCommentsData = [];
let postLikesData = {}; // In-memory storage for likes: { postId: [userId1, userId2, ...] }

// Load likes data from file
function loadLikesData() {
    try {
        const likesPath = './data/blogLikes.json';
        const likesContent = fs.readFileSync(likesPath, 'utf8');
        postLikesData = JSON.parse(likesContent);
        console.log(`✅ Loaded blog likes data from blogLikes.json`);
    } catch (error) {
        console.log('ℹ️ No existing blogLikes.json, will create on first like');
        postLikesData = {};
    }
}

try {
    const blogPostsPath = './data/blogPosts.json';
    blogPostsData = JSON.parse(fs.readFileSync(blogPostsPath, 'utf8'));
    console.log(`✅ Loaded ${blogPostsData.length} blog posts from blogPosts.json`);
} catch (error) {
    console.error('❌ Error loading blogPosts.json:', error);
    blogPostsData = [];
}

// Load blog comments data
try {
    const blogCommentsPath = './data/blogComments.json';
    blogCommentsData = JSON.parse(fs.readFileSync(blogCommentsPath, 'utf8'));
    console.log(`✅ Loaded blog comments from blogComments.json`);
} catch (error) {
    console.error('❌ Error loading blogComments.json:', error);
    blogCommentsData = [];
}

// Load admins data
let adminsData = [];
try {
    const adminsPath = './data/admins.json';
    adminsData = JSON.parse(fs.readFileSync(adminsPath, 'utf8'));
    console.log(`✅ Loaded ${adminsData.length} admins from admins.json`);
} catch (error) {
    console.error('❌ Error loading admins.json:', error);
    adminsData = [];
}

// Load users data
let usersData = [];
try {
    const usersPath = './data/users.json';
    usersData = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
    console.log(`✅ Loaded ${usersData.length} users from users.json`);
} catch (error) {
    console.error('❌ Error loading users.json:', error);
    usersData = [];
}

// Load likes data after other data is loaded
loadLikesData();

// Helper function to save blog posts data
function saveBlogPostsData() {
    try {
        const blogPostsPath = './data/blogPosts.json';
        fs.writeFileSync(blogPostsPath, JSON.stringify(blogPostsData, null, 2));
        console.log('✅ Blog posts data saved successfully');
    } catch (error) {
        console.error('❌ Error saving blog posts data:', error);
    }
}

// Helper function to save blog comments data
function saveBlogCommentsData() {
    try {
        const blogCommentsPath = './data/blogComments.json';
        fs.writeFileSync(blogCommentsPath, JSON.stringify(blogCommentsData, null, 2));
        console.log('✅ Blog comments data saved successfully');
    } catch (error) {
        console.error('❌ Error saving blog comments data:', error);
    }
}

// Helper function to save likes data
function saveLikesData() {
    try {
        const likesPath = './data/blogLikes.json';
        fs.writeFileSync(likesPath, JSON.stringify(postLikesData, null, 2));
        console.log('✅ Blog likes data saved successfully');
    } catch (error) {
        console.error('❌ Error saving blog likes data:', error);
    }
}

// helpers to load admins and users data

function enrichCommentWithUserData(comment) {
    // Check both 'id' and 'userId' fields for backwards compatibility
    const user = usersData.find(u => u.userId === comment.userId || u.id === comment.userId);
    return {
        ...comment,
        userName: user ? user.username : "Anonymous"
    };
}

// Helper function to enrich a post with author details
function enrichPostWithAuthorData(post) {
    const author = adminsData.find(admin => admin.id === post.authorId || admin.username === post.authorId);

    // Find comments for this post from the separate comments file
    const postComments = blogCommentsData.find(entry => entry.postId === post.postId);
    const comments = postComments ? postComments.comments : [];
    
    // Get likes for this post
    const likeCount = postLikesData[post.postId] ? postLikesData[post.postId].length : 0;

    // Enrich the post with author name and comments
    const enrichedPost = {
        ...post,
        authorName: author ? author.name : "Unknown Author",
        comments: comments.map(enrichCommentWithUserData),
        likeCount: likeCount
    };

    return enrichedPost;
}


// Blog controller: Get blog profiles page
exports.getBlogProfiles = (req, res) => {
    res.render("blog-profiles", { authors: adminsData });;
};

// Blog controller: Get blog posts by author
exports.getBlogPage = (req, res) => {
    const { authorId } = req.params;

    // Find author by id or username (authorId in URL can be either)
    const author = adminsData.find(admin => admin.id === authorId || admin.username === authorId);
    
    if (!author) {
        return res.status(404).render("error", { message: "Author not found" });
    }

    // Get posts for this author - match by username (which is used as authorId in posts)
    let authorPosts = blogPostsData.filter(post => 
        post.authorId === author.username || post.authorId === author.id
    );
    
    // Enrich all posts with author and comment data
    authorPosts = authorPosts.map(enrichPostWithAuthorData);

    res.render("blog-page", {
        posts: authorPosts,
        author,
        authorId
    });
};

// Blog controller: Get single blog post
exports.getBlogContent = (req, res) => {
    const { postId } = req.params;

    // Find the post
    let post = blogPostsData.find(p => p.postId === postId);

    if (!post) {
        return res.status(404).render("error", { message: "Blog post not found" });
    }

    // Enrich post with author and comment user data
    post = enrichPostWithAuthorData(post);

    res.render("blog-content", { 
        post,
        user: req.session?.user || null
    });
};

// Blog controller: Add a comment to a blog post
exports.addComment = (req, res) => {
    try {
        const { postId } = req.params;
        const { commentText } = req.body;

        // REQUIRE LOGIN to comment
        if (!req.session || !req.session.user) {
            return res.status(401).redirect(`/login?redirect=/blog-content/${postId}`);
        }

        // Validate comment text
        if (!commentText || commentText.trim().length === 0) {
            return res.redirect(`/blog-content/${postId}?error=Comment+cannot+be+empty`);
        }

        // Check if the blog post exists
        const post = blogPostsData.find(p => p.postId === postId);

        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        // Get logged-in user info
        const userId = req.session.user.id;
        const userName = req.session.user.username;

        // Create new comment object
        const newComment = {
            commentId: `COM${Date.now()}`,
            userId,
            userName,
            text: commentText.trim(),
            timestamp: new Date().toISOString()
        };

        // Find or create the post's comment entry in blogComments
        let postCommentsEntry = blogCommentsData.find(entry => entry.postId === postId);
        
        if (!postCommentsEntry) {
            // Create new entry if it doesn't exist
            postCommentsEntry = {
                postId,
                comments: []
            };
            blogCommentsData.push(postCommentsEntry);
        }

        // Add comment to the post's comments
        postCommentsEntry.comments.push(newComment);

        // Save the updated blog comments data
        saveBlogCommentsData();

        console.log(`✅ Comment added to post ${postId} by user ${userName}`);

        // Redirect back to the blog post
        res.redirect(`/blog-content/${postId}`);

    } catch (error) {
        console.error('❌ Error adding comment:', error);
        res.status(500).render("error", { 
            message: "An error occurred while posting your comment. Please try again.",
            error: error.message
        });
    }
};

// Blog controller: Edit a comment
exports.editComment = (req, res) => {
    try {
        const { postId, commentId } = req.params;
        const { commentText } = req.body;

        // REQUIRE LOGIN to edit comment
        if (!req.session || !req.session.user) {
            return res.status(401).redirect(`/login?redirect=/blog-content/${postId}`);
        }

        // Validate comment text
        if (!commentText || commentText.trim().length === 0) {
            return res.redirect(`/blog-content/${postId}?error=Comment+cannot+be+empty`);
        }

        // Check if the blog post exists
        const post = blogPostsData.find(p => p.postId === postId);
        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        // Find the post's comments
        let postCommentsEntry = blogCommentsData.find(entry => entry.postId === postId);
        if (!postCommentsEntry) {
            return res.status(404).render("error", { message: "Comments not found" });
        }

        // Find the comment
        const comment = postCommentsEntry.comments.find(c => c.commentId === commentId);
        if (!comment) {
            return res.status(404).render("error", { message: "Comment not found" });
        }

        // Check authorization: admin can edit any comment, users can only edit their own
        const currentUserId = req.session.user.id;
        if (comment.userId !== currentUserId && !req.session.user.isAdmin) {
            return res.status(403).render("error", { message: "You can only edit your own comments" });
        }

        // Update comment
        comment.text = commentText.trim();
        comment.timestamp = new Date().toISOString();

        // Save the updated blog comments data
        saveBlogCommentsData();

        console.log(`✅ Comment ${commentId} edited by user ${comment.userName}`);

        // Redirect back to the blog post
        res.redirect(`/blog-content/${postId}`);

    } catch (error) {
        console.error('❌ Error editing comment:', error);
        res.status(500).render("error", { 
            message: "An error occurred while editing your comment. Please try again.",
            error: error.message
        });
    }
};

// Blog controller: Delete a comment
exports.deleteComment = (req, res) => {
    try {
        const { postId, commentId } = req.params;

        // REQUIRE LOGIN to delete comment
        if (!req.session || !req.session.user) {
            return res.status(401).redirect(`/login?redirect=/blog-content/${postId}`);
        }

        // Check if the blog post exists
        const post = blogPostsData.find(p => p.postId === postId);
        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        // Find the post's comments
        let postCommentsEntry = blogCommentsData.find(entry => entry.postId === postId);
        if (!postCommentsEntry) {
            return res.status(404).render("error", { message: "Comments not found" });
        }

        // Find the comment index
        const commentIndex = postCommentsEntry.comments.findIndex(c => c.commentId === commentId);
        if (commentIndex === -1) {
            return res.status(404).render("error", { message: "Comment not found" });
        }

        const comment = postCommentsEntry.comments[commentIndex];

        // Check authorization: admin can delete any comment, users can only delete their own
        const currentUserId = req.session.user.id;
        if (comment.userId !== currentUserId && !req.session.user.isAdmin) {
            return res.status(403).render("error", { message: "You can only delete your own comments" });
        }

        // Remove the comment
        postCommentsEntry.comments.splice(commentIndex, 1);

        // Save the updated blog comments data
        saveBlogCommentsData();

        console.log(`✅ Comment ${commentId} deleted by user ${comment.userName}`);

        // Redirect back to the blog post
        res.redirect(`/blog-content/${postId}`);

    } catch (error) {
        console.error('❌ Error deleting comment:', error);
        res.status(500).render("error", { 
            message: "An error occurred while deleting your comment. Please try again.",
            error: error.message
        });
    }
};

// Admin: Check if user is an admin
function isAdmin(req) {
    return req.session && req.session.user && req.session.user.isAdmin === true;
}

// Admin: Get admin dashboard to view/create/edit posts
exports.getAdminDashboard = (req, res) => {
    // Check if user is logged in as admin
    if (!isAdmin(req)) {
        return res.status(403).redirect('/login');
    }

    // Get admin ID (username) and actual ID from session
    const adminId = req.session?.user?.id;  // This is the username (e.g., "DUNG")
    const adminUserId = req.session?.user?.userId;  // This is the actual ID (e.g., "s3938224")
    
    // Verify admin exists in admins.json
    const admin = adminsData.find(a => a.id === adminUserId || a.username === adminId);
    if (!admin) {
        return res.status(403).render("error", { message: "Admin profile not found" });
    }
    
    const adminPosts = blogPostsData.filter(post => post.authorId === adminId);
    
    // Enrich posts with author data for display
    const enrichedPosts = adminPosts.map(enrichPostWithAuthorData);

    res.render("admin-blog", {
        posts: enrichedPosts,
        admin,
        adminId,
        adminName: admin.name,
        user: req.session?.user || null
    });
};

// Admin: Create new blog post
exports.createBlogPost = (req, res) => {
    try {
        // Check if user is admin
        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can create blog posts" });
        }

        const { title, body, category, featuredImage, summary } = req.body;

        // Validate required fields
        if (!title || !body || !category) {
            return res.status(400).json({ error: "Title, body, and category are required" });
        }

        const adminId = req.session?.user?.id;  // Username from session
        
        // Validate adminId exists and is not empty
        if (!adminId) {
            console.error(`❌ Admin ID not found in session`);
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        const newPost = {
            postId: `BLOG${Date.now()}`,
            authorId: adminId,
            category,
            title: title.trim(),
            summary: summary ? summary.trim() : title.trim(),
            body: body.trim(),
            featuredImage: featuredImage || '/images/default-blog.png',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        blogPostsData.push(newPost);
        saveBlogPostsData();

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

// Admin: Update blog post
exports.updateBlogPost = (req, res) => {
    try {
        const { postId } = req.params;
        const { title, body, category, featuredImage, summary } = req.body;

        // Check if user is admin
        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can edit blog posts" });
        }

        // Get admin ID from session
        const adminId = req.session?.user?.id;
        if (!adminId) {
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        // Find the post
        const post = blogPostsData.find(p => p.postId === postId);
        if (!post) {
            return res.status(404).json({ error: "Blog post not found" });
        }
        
        // Verify that the admin owns this post (only admins can edit their own posts)
        if (post.authorId !== adminId) {
            console.error(`❌ Admin ${adminId} tried to edit post by ${post.authorId}`);
            return res.status(403).json({ error: "You can only edit your own blog posts" });
        }

        // Validate required fields
        if (!title || !body || !category) {
            return res.status(400).json({ error: "Title, body, and category are required" });
        }

        // Update post
        const adminUsername = req.session?.user?.username || 'Admin';
        post.title = title.trim();
        post.body = body.trim();
        post.category = category;
        post.summary = summary ? summary.trim() : title.trim();
        if (featuredImage) post.featuredImage = featuredImage;
        post.updatedAt = new Date().toISOString();

        saveBlogPostsData();

        console.log(`✅ Blog post ${postId} updated by admin ${adminUsername} (${adminId})`);
        
        res.json({ 
            success: true, 
            message: "Blog post updated successfully"
        });

    } catch (error) {
        console.error('❌ Error updating blog post:', error);
        res.status(500).json({ error: "Failed to update blog post" });
    }
};

// Admin: Delete blog post
exports.deleteBlogPost = (req, res) => {
    try {
        const { postId } = req.params;

        // Check if user is admin
        if (!isAdmin(req)) {
            return res.status(403).json({ error: "Only admins can delete blog posts" });
        }

        // Get admin ID from session
        const adminId = req.session?.user?.id;
        const adminUsername = req.session?.user?.username || 'Admin';
        if (!adminId) {
            return res.status(403).json({ error: "Admin session not found. Please log in again." });
        }

        // Find the post
        const postIndex = blogPostsData.findIndex(p => p.postId === postId);
        if (postIndex === -1) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        const post = blogPostsData[postIndex];
        
        // Verify that the admin owns this post (only admins can delete their own posts)
        if (post.authorId !== adminId) {
            console.error(`❌ Admin ${adminId} tried to delete post by ${post.authorId}`);
            return res.status(403).json({ error: "You can only delete your own blog posts" });
        }

        // Remove post from array
        blogPostsData.splice(postIndex, 1);

        // Remove associated comments
        const commentIndex = blogCommentsData.findIndex(entry => entry.postId === postId);
        if (commentIndex !== -1) {
            blogCommentsData.splice(commentIndex, 1);
        }

        saveBlogPostsData();
        saveBlogCommentsData();

        console.log(`✅ Blog post ${postId} deleted by admin ${adminUsername} (${adminId})`);
        
        res.json({ 
            success: true, 
            message: "Blog post deleted successfully"
        });

    } catch (error) {
        console.error('❌ Error deleting blog post:', error);
        res.status(500).json({ error: "Failed to delete blog post" });
    }
};

// Blog: Toggle like on a post
exports.toggleLike = (req, res) => {
    try {
        const { postId } = req.params;

        // Check if the blog post exists
        const post = blogPostsData.find(p => p.postId === postId);
        if (!post) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        // Initialize likes array for this post if it doesn't exist
        if (!postLikesData[postId]) {
            postLikesData[postId] = [];
        }

        // Get current user ID (use "anonymous" if not logged in)
        const userId = req.session && req.session.user ? req.session.user.id : `anon-${req.ip}`;

        const likesArray = postLikesData[postId];
        const likeIndex = likesArray.indexOf(userId);

        if (likeIndex > -1) {
            // User already liked, so remove the like
            likesArray.splice(likeIndex, 1);
            saveLikesData();
            console.log(`✅ Like removed from post ${postId} by user ${userId}`);
            return res.json({ 
                success: true, 
                liked: false,
                likeCount: likesArray.length
            });
        } else {
            // Add like
            likesArray.push(userId);
            saveLikesData();
            console.log(`✅ Like added to post ${postId} by user ${userId}`);
            return res.json({ 
                success: true, 
                liked: true,
                likeCount: likesArray.length
            });
        }

    } catch (error) {
        console.error('❌ Error toggling like:', error);
        res.status(500).json({ error: "Failed to toggle like" });
    }
};

// Blog: Get like count and status for a post
exports.getLikeStatus = (req, res) => {
    try {
        const { postId } = req.params;

        // Check if the blog post exists
        const post = blogPostsData.find(p => p.postId === postId);
        if (!post) {
            return res.status(404).json({ error: "Blog post not found" });
        }

        const likesArray = postLikesData[postId] || [];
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

// Controller function to handle the '/sitemap' route
exports.getSiteMap = (req, res) => {
    res.render("sitemap");
};