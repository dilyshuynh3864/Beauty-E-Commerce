const path = require('path');
const fs = require("fs");

// Load blog posts data
let blogPostsData = [];
let blogCommentsData = [];

try {
    const blogPostsPath = './data/blogPosts.json';
    blogPostsData = JSON.parse(fs.readFileSync(blogPostsPath, 'utf8'));
    console.log(`✅ Loaded ${blogPostsData.length} blog posts from blogPosts.json`);
} catch (error) {
    console.error('❌ Error loading blogPosts.json:', error);
    blogPostsData = [];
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

// helpers to load admins and users data

function enrichCommentWithUserData(comment) {
    const user = usersData.find(u => u.id === comment.userId);
    return {
        ...comment,
        userName: user ? user.username : "Anonymous"
    };
}

// Helper function to enrich a post with author details
function enrichPostWithAuthorData(post) {
    const author = adminsData.find(admin => admin.id === post.authorId);

    // Find comments for this post from the separate comments file
    const postComments = blogCommentsData.find(entry => entry.postId === post.postId);
    const comments = postComments ? postComments.comments : [];

    // Enrich the post with author name and comments
    const enrichedPost = {
        ...post,
        authorName: author ? author.name : "Unknown Author",
        comments: comments.map(enrichCommentWithUserData)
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

    // Get posts for this author
    let authorPosts = blogPostsData.filter(post => post.authorId === authorId);
    
    // Enrich all posts with author and comment data
    authorPosts = authorPosts.map(enrichPostWithAuthorData);

    // Find author details
    const author = adminsData.find(admin => admin.id === authorId);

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

    res.render("blog-content", { post });
};

// Blog controller: Add a comment to a blog post
exports.addComment = (req, res) => {
    try {
        const { postId } = req.params;
        const { commentText } = req.body;

        // Validate comment text
        if (!commentText || commentText.trim().length === 0) {
            return res.redirect(`/blog-content/${postId}?error=Comment+cannot+be+empty`);
        }

        // Check if the blog post exists
        const post = blogPostsData.find(p => p.postId === postId);

        if (!post) {
            return res.status(404).render("error", { message: "Blog post not found" });
        }

        // Use guest user if not logged in
        let userId = "guest";
        let userName = "Guest";
        /*
        // Uncomment this block to require login for commenting
        if (!req.session || !req.session.user) {
            return res.status(401).redirect('/login');
        }
        userId = req.session.user.id;
        userName = req.session.user.username;
        */
        if (req.session && req.session.user) {
            userId = req.session.user.id;
            userName = req.session.user.username;
        }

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

// Controller function to handle the '/sitemap' route
exports.getSiteMap = (req, res) => {
    res.render("sitemap");
};