const path = require("path");
const fs = require("fs");
const Post = require('../db/post'); // Import the Post model
const User = require('../db/user'); // Import the User model

// Cache for users data - will be loaded from database
let usersData = [];
let usersLastLoaded = 0;
const USERS_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Function to load users from database with caching
async function loadUsersFromDatabase() {
  try {
    const now = Date.now();

    // Check if we need to refresh the cache
    if (usersData.length === 0 || (now - usersLastLoaded) > USERS_CACHE_DURATION) {
      console.log('🔄 Loading users from database...');

      const users = await User.find({})
        .select('userId username email avatar role status firstName lastName isAdmin')
        .exec();

      usersData = users.map(user => ({
        userId: user.userId,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
        firstName: user.firstName,
        lastName: user.lastName,
        isAdmin: user.isAdmin || false
      }));

      usersLastLoaded = now;
      console.log(`✅ Loaded ${usersData.length} users from database`);
    }

    return usersData;
  } catch (error) {
    console.error("❌ Error loading users from database:", error);

    // Fallback to JSON file if database fails
    try {
      const usersPath = "./data/users.json";
      if (fs.existsSync(usersPath)) {
        const jsonUsers = JSON.parse(fs.readFileSync(usersPath, "utf8"));
        console.log(`📝 Fallback: Loaded ${jsonUsers.length} users from JSON file`);
        return jsonUsers;
      }
    } catch (jsonError) {
      console.error("❌ Error loading users from JSON fallback:", jsonError);
    }

    return [];
  }
}

// Initialize users data on startup
(async () => {
  usersData = await loadUsersFromDatabase();
})();

// Helper function to find user by ID - moved from user controller
async function findUserById(userId) {
  try {
    const user = await User.findOne({ userId: userId }).exec();
    return user;
  } catch (error) {
    console.error('❌ Error finding user by ID:', error);
    return null;
  }
}

// Helper function to get user display info - moved from user controller
async function getUserDisplayInfo(userId) {
  try {
    const user = await findUserById(userId);
    if (user) {
      return {
        userId: user.userId,
        username: user.username ? `@${user.username}` : `@User${userId}`,
        avatar: user.avatar || '/images/user-ava-1.png',
        firstName: user.firstName || user.firstname,
        lastName: user.lastName || user.lastname
      };
    }
    return {
      userId: userId,
      username: `@User${userId}`,
      avatar: '/images/user-ava-1.png',
      firstName: '',
      lastName: ''
    };
  } catch (error) {
    console.error('❌ Error getting user display info:', error);
    return {
      userId: userId,
      username: `@User${userId}`,
      avatar: '/images/user-ava-1.png',
      firstName: '',
      lastName: ''
    };
  }
}

// Helper function to search users - moved from user controller
async function searchUsersInDatabase(query) {
  try {
    console.log('🔍 Searching users in database for:', query);

    if (!query || query.trim().length < 2) {
      return {
        success: false,
        error: 'Search query must be at least 2 characters long'
      };
    }

    // Search for users with username containing the query (case-insensitive)
    const users = await User.find({
      username: { $regex: query.trim(), $options: 'i' }
    })
      .select('userId username avatar status')
      .limit(10)
      .exec();

    console.log(`📊 Found ${users.length} users matching "${query}" in database`);

    return {
      success: true,
      users: users.map(user => ({
        userId: user.userId,
        username: user.username,
        avatar: user.avatar || '/images/user-ava-1.png',
        status: user.status || 'active'
      })),
      query: query,
      total: users.length
    };
  } catch (err) {
    console.error('❌ Error searching users in database:', err);
    return {
      success: false,
      error: 'Failed to search users',
      details: err.message
    };
  }
}

// Initialize users data on startup
(async () => {
  usersData = await loadUsersFromDatabase();
})();

// Helper function to get random avatar
function getRandomAvatar() {
  const avatars = [
    "/images/user-ava-1.png",
    "/images/user-ava-2.png",
    "/images/user-ava-3.png",
    "/images/user-ava-4.png",
    "/images/user-ava-5.png",
    "/images/user-ava-6.png",
  ];
  return avatars[Math.floor(Math.random() * avatars.length)];
}

// Add the missing requireAuth middleware export
exports.requireAuth = (req, res, next) => {
  if (req.session && req.session.user) {
    // Refresh session
    req.session.touch();
    next();
  } else {
    req.session.redirectTo = req.originalUrl;
    res.redirect("/login");
  }
};

// Helper function to check authentication (middleware)
exports.requireAuth = (req, res, next) => {
  if (req.session && req.session.user) {
    // Refresh session
    req.session.touch();
    next();
  } else {
    req.session.redirectTo = req.originalUrl;
    res.redirect("/login");
  }
};

// Category mapping based on beauty topics
const categoryMapping = {
  foundation: { name: "Makeup", slug: "makeup", icon: "💄", color: "#dc3545" },
  exfoliate: {
    name: "Skincare",
    slug: "skincare",
    icon: "🧴",
    color: "#28a745",
  },
  lotion: { name: "Body Care", slug: "bodycare", icon: "🧴", color: "#17a2b8" },
  shampoo: {
    name: "Hair Care",
    slug: "haircare",
    icon: "💇‍♀️",
    color: "#007bff",
  },
  mascara: { name: "Makeup", slug: "makeup", icon: "💄", color: "#dc3545" },
  sunscreen: {
    name: "Skincare",
    slug: "skincare",
    icon: "🧴",
    color: "#28a745",
  },
  hair: { name: "Hair Care", slug: "haircare", icon: "💇‍♀️", color: "#007bff" },
  primer: { name: "Makeup", slug: "makeup", icon: "💄", color: "#dc3545" },
  scrub: { name: "Body Care", slug: "bodycare", icon: "🧴", color: "#17a2b8" },
  spray: { name: "Makeup", slug: "makeup", icon: "💄", color: "#dc3545" },
};

// Helper function to determine category from title
function getCategoryFromTitle(title) {
  const lowerTitle = title.toLowerCase();

  if (
    lowerTitle.includes("foundation") ||
    lowerTitle.includes("mascara") ||
    lowerTitle.includes("primer") ||
    lowerTitle.includes("spray")
  ) {
    return categoryMapping["foundation"];
  } else if (
    lowerTitle.includes("exfoliate") ||
    lowerTitle.includes("sunscreen")
  ) {
    return categoryMapping["exfoliate"];
  } else if (lowerTitle.includes("hair") || lowerTitle.includes("shampoo")) {
    return categoryMapping["hair"];
  } else if (
    lowerTitle.includes("lotion") ||
    lowerTitle.includes("scrub") ||
    lowerTitle.includes("body")
  ) {
    return categoryMapping["lotion"];
  } else {
    return { name: "General", slug: "general", icon: "💬", color: "#6c757d" };
  }
}

// Helper function to calculate time ago
function getTimeAgo(dateString) {
  const now = new Date();
  const postDate = new Date(dateString);
  const diffInMilliseconds = now - postDate;
  const diffInHours = Math.floor(diffInMilliseconds / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInHours / 24);

  if (diffInDays > 0) {
    return `${diffInDays} day${diffInDays > 1 ? "s" : ""} ago`;
  } else if (diffInHours > 0) {
    return `${diffInHours} hr${diffInHours > 1 ? "s" : ""} ago`;
  } else {
    return "Just now";
  }
}

// Helper function to generate display username from user_id - updated to work with database
async function generateDisplayUsername(userId) {
  // Use the imported findUserById function instead of local users cache
  const user = await findUserById(userId);

  if (user && user.username) {
    return `@${user.username}`;
  }

  return `@User${userId}`;
}

// Helper function to find user by ID - updated to work with database
async function findUserById(userId) {
  const users = await loadUsersFromDatabase();
  return users.find((u) =>
    u.userId === userId ||
    u.userId === String(userId) ||
    String(u.userId) === String(userId)
  );
}

// Helper function to get category icon from slug
function getCategoryIcon(categorySlug) {
  const iconMap = {
    makeup: "💄",
    "make-up": "💄",
    skincare: "🧴",
    "skin-care": "🧴",
    haircare: "💇‍♀️",
    "hair-care": "💇‍♀️",
    bodycare: "🧼",
    "body-care": "🧼",
  };
  return iconMap[categorySlug] || "💬";
}

// Helper function to get category color from slug
function getCategoryColor(categorySlug) {
  const colorMap = {
    makeup: "#dc3545",
    "make-up": "#dc3545",
    skincare: "#28a745",
    "skin-care": "#28a745",
    haircare: "#007bff",
    "hair-care": "#007bff",
    bodycare: "#17a2b8",
    "body-care": "#17a2b8",
  };
  return colorMap[categorySlug] || "#6c757d";
}

// Controller function to handle the '/forum' route - updated to use database users
exports.getForum = async (req, res) => {
  try {
    console.log('🔍 Fetching posts from database...');

    // Load users from database first
    const users = await loadUsersFromDatabase();

    // Fetch only 10 posts from database, sorted by creation date (newest first)
    const postsData = await Post.find({})
      .sort({ created_date: -1 })
      .limit(10)
      .exec();

    console.log(`📊 Found ${postsData.length} posts from database (limited to 10)`);

    const enrichedPosts = await Promise.all(postsData.map(async (post) => {
      const category = post.category
        ? {
          name:
            post.category.charAt(0).toUpperCase() +
            post.category.slice(1).replace("-", " "),
          slug: post.category,
          icon: getCategoryIcon(post.category),
          color: getCategoryColor(post.category),
        }
        : getCategoryFromTitle(post.title);

      // Use imported findUserById function
      const user = await findUserById(post.user_id);

      console.log(`Post ${post.post_id} user_id: ${post.user_id}, found user:`, user ? user.username : 'NOT FOUND');

      const username = user && user.username
        ? `@${user.username}`
        : await generateDisplayUsername(post.user_id);
      const avatar = user && user.avatar ? user.avatar : getRandomAvatar();

      return {
        postId: post.post_id,
        userId: post.user_id,
        title: post.title || 'Untitled Post',
        body: post.body || 'No content available',
        images: post.images || [],
        createdAt: post.created_date,
        comments: post.comments || [],
        votes: post.votes || [],
        voteCount: post.votes ? post.votes.length : 0,
        user: {
          username: username,
          avatar: avatar,
          userId: post.user_id,
        },
        category: category,
        timeAgo: getTimeAgo(post.created_date || new Date()),
        commentCount: post.comments ? post.comments.length : 0,
        formattedDate: new Date(post.created_date || new Date()).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
        excerpt:
          post.body && post.body.length > 150
            ? post.body.substring(0, 150) + "..."
            : post.body || 'No content available',
      };
    }));

    console.log('Enriched posts sample:', enrichedPosts[0]); // Debug log

    // Get total count for pagination
    const totalPosts = await Post.countDocuments({});

    res.render("discussion-forum-page", {
      posts: enrichedPosts,
      totalPosts: totalPosts,
      categories: Object.values(categoryMapping).filter(
        (v, i, a) => a.findIndex((t) => t.slug === v.slug) === i
      ),
      user: req.session && req.session.user ? req.session.user : null,
    });
  } catch (error) {
    console.error("❌ Error serving forum data:", error);
    res.render("discussion-forum-page", {
      posts: [],
      totalPosts: 0,
      categories: [],
      error: "Unable to load forum posts",
      user: req.session && req.session.user ? req.session.user : null,
    });
  }
};

// Controller function to load more posts - NEW
exports.loadMorePosts = async (req, res) => {
  try {
    const { skip = 0, limit = 10 } = req.query;
    const skipNum = parseInt(skip) || 0;
    const limitNum = parseInt(limit) || 10;

    console.log(`🔍 Loading more posts: skip ${skipNum}, limit ${limitNum}`);

    // Load users from database first
    const users = await loadUsersFromDatabase();

    // Fetch posts from database with skip and limit for pagination
    const postsData = await Post.find({})
      .sort({ created_date: -1 })
      .skip(skipNum)
      .limit(limitNum)
      .exec();

    console.log(`📊 Found ${postsData.length} more posts from database`);

    const enrichedPosts = await Promise.all(postsData.map(async (post) => {
      const category = post.category
        ? {
          name:
            post.category.charAt(0).toUpperCase() +
            post.category.slice(1).replace("-", " "),
          slug: post.category,
          icon: getCategoryIcon(post.category),
          color: getCategoryColor(post.category),
        }
        : getCategoryFromTitle(post.title);

      // Use imported findUserById function
      const user = await findUserById(post.user_id);

      const username = user && user.username
        ? `@${user.username}`
        : await generateDisplayUsername(post.user_id);
      const avatar = user && user.avatar ? user.avatar : getRandomAvatar();

      return {
        postId: post.post_id,
        userId: post.user_id,
        title: post.title || 'Untitled Post',
        body: post.body || 'No content available',
        images: post.images || [],
        createdAt: post.created_date,
        comments: post.comments || [],
        votes: post.votes || [],
        voteCount: post.votes ? post.votes.length : 0,
        user: {
          username: username,
          avatar: avatar,
          userId: post.user_id,
        },
        category: category,
        timeAgo: getTimeAgo(post.created_date || new Date()),
        commentCount: post.comments ? post.comments.length : 0,
        formattedDate: new Date(post.created_date || new Date()).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
        excerpt:
          post.body && post.body.length > 150
            ? post.body.substring(0, 150) + "..."
            : post.body || 'No content available',
      };
    }));

    // Get total count for determining if there are more posts
    const totalPosts = await Post.countDocuments({});
    const hasMore = (skipNum + limitNum) < totalPosts;

    res.json({
      success: true,
      posts: enrichedPosts,
      hasMore: hasMore,
      totalPosts: totalPosts,
      currentSkip: skipNum,
      nextSkip: skipNum + limitNum
    });

  } catch (error) {
    console.error("❌ Error loading more posts:", error);
    res.status(500).json({
      success: false,
      error: "Failed to load more posts",
      details: error.message
    });
  }
};

// Controller function to serve users data via API /api/users/forum - updated to use database
exports.apiUser = async (req, res) => {
  try {
    console.log("📂 Fetching users from database via forum API...");

    const users = await loadUsersFromDatabase();

    // Return only necessary user data (username, userId) for forum search purposes
    const usersForSearch = users.map((user) => ({
      userId: user.userId,
      username: user.username,
    }));

    console.log(`✅ Serving ${usersForSearch.length} users for forum search from database`);
    res.json(usersForSearch);
  } catch (error) {
    console.error("❌ Error serving users data:", error);
    res.status(500).json({
      error: "Failed to load users data",
      details: error.message
    });
  }
};

// Controller function to create a new post
exports.createPost = async (req, res) => {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        error: "You must be logged in to create a post",
      });
    }

    const { title, body, category } = req.body;

    if (!title || !body) {
      return res.status(400).json({
        success: false,
        error: "Title and body are required",
      });
    }

    if (title.length < 5) {
      return res.status(400).json({
        success: false,
        error: "Title must be at least 5 characters long",
      });
    }

    if (body.length < 10) {
      return res.status(400).json({
        success: false,
        error: "Post content must be at least 10 characters long",
      });
    }

    // Get the next post_id from database
    const lastPost = await Post.findOne({}).sort({ post_id: -1 }).exec();
    const newPostId = lastPost ? lastPost.post_id + 1 : 1;

    const newPost = new Post({
      post_id: newPostId,
      user_id: req.session.user.userId,
      title: title.trim(),
      body: body.trim(),
      category: category || "general",
      created_date: new Date(),
      images: [],
      comments: [],
    });

    await newPost.save();

    console.log(
      `✅ New post created: ID ${newPostId} by user ${req.session.user.username}`
    );

    res.status(201).json({
      success: true,
      postId: newPostId,
      post: {
        postId: newPostId,
        userId: req.session.user.userId,
        title: newPost.title,
        body: newPost.body,
        category: newPost.category,
        createdAt: newPost.created_date,
      },
      message: "Post created successfully",
    });
  } catch (error) {
    console.error("❌ Create post error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to create post",
      details: error.message,
    });
  }
};

// Controller function to update a post
exports.updatePost = async (req, res) => {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        error: "You must be logged in to update a post",
      });
    }

    const postId = parseInt(req.params.postId);
    const { title, body, category } = req.body;

    if (!title || !body) {
      return res.status(400).json({
        success: false,
        error: "Title and body are required",
      });
    }

    if (title.length < 5) {
      return res.status(400).json({
        success: false,
        error: "Title must be at least 5 characters long",
      });
    }

    if (body.length < 10) {
      return res.status(400).json({
        success: false,
        error: "Post content must be at least 10 characters long",
      });
    }

    const post = await Post.findOne({ post_id: postId });
    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    // Allow admins to edit any post, or users to edit their own
    if (post.user_id !== req.session.user.userId && !req.session.user.isAdmin) {
      return res.status(403).json({
        success: false,
        error: "You can only edit your own posts",
      });
    }

    post.title = title.trim();
    post.body = body.trim();
    if (category) {
      post.category = category;
    }
    post.updated_date = new Date();

    await post.save();

    console.log(
      `✅ Post ${postId} updated by user ${req.session.user.username}`
    );

    res.json({
      success: true,
      post: {
        postId: post.post_id,
        title: post.title,
        body: post.body,
        category: post.category,
        updatedAt: post.updated_date,
      },
      message: "Post updated successfully",
    });
  } catch (error) {
    console.error("❌ Update post error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update post",
      details: error.message,
    });
  }
};

// Controller function to update a comment
exports.updateComment = async (req, res) => {
  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        error: "You must be logged in to update a comment",
      });
    }

    const postId = parseInt(req.params.postId);
    const commentId = parseInt(req.params.commentId);
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: "Comment text is required",
      });
    }

    if (text.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: "Comment must be at least 3 characters long",
      });
    }

    // Find post in database
    const post = await Post.findOne({ post_id: postId });
    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    if (!post.comments || !Array.isArray(post.comments)) {
      return res.status(404).json({
        success: false,
        error: "No comments found for this post",
      });
    }

    const comment = post.comments.find(c => c.comment_id === commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        error: "Comment not found",
      });
    }

    // Allow admins to edit any comment, or users to edit their own
    if (
      comment.user_id !== req.session.user.userId &&
      !req.session.user.isAdmin
    ) {
      return res.status(403).json({
        success: false,
        error: "You can only edit your own comments",
      });
    }

    // Update the comment
    comment.comment_text = text.trim();
    comment.updated_date = new Date();

    // Save to database
    await post.save();

    console.log(
      `✅ Comment ${commentId} in post ${postId} updated by user ${req.session.user.username}`
    );

    res.json({
      success: true,
      comment: {
        commentId: comment.comment_id,
        text: comment.comment_text,
        updatedAt: comment.updated_date,
      },
      message: "Comment updated successfully",
    });
  } catch (error) {
    console.error("❌ Update comment error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update comment",
      details: error.message,
    });
  }
};

// Controller function to delete a post
exports.deletePost = async (req, res) => {
  console.log("🔍 DELETE POST CONTROLLER CALLED");
  console.log("Request params:", req.params);
  console.log("Request method:", req.method);
  console.log("Session user:", req.session?.user);

  try {
    if (!req.session || !req.session.user) {
      console.log("❌ Not authenticated");
      return res.status(401).json({
        success: false,
        error: "You must be logged in to delete a post",
      });
    }

    const postId = parseInt(req.params.postId);
    console.log("📝 Attempting to delete post:", postId);

    const post = await Post.findOne({ post_id: postId });
    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    // Allow admins to delete any post, or users to delete their own
    if (post.user_id !== req.session.user.userId && !req.session.user.isAdmin) {
      console.log("❌ User does not own post and is not admin");
      return res.status(403).json({
        success: false,
        error: "You can only delete your own posts",
      });
    }

    const postTitle = post.title;

    await Post.deleteOne({ post_id: postId });

    console.log(
      `✅ Post ${postId} ("${postTitle}") deleted by user ${req.session.user.username}`
    );

    res.json({
      success: true,
      postId: postId,
      message: "Post deleted successfully",
    });
  } catch (error) {
    console.error("❌ Delete post error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete post",
      details: error.message,
    });
  }
};

// Controller function to delete a forum comment
exports.deleteForumComment = async (req, res) => {
  console.log("🔍 DELETE FORUM COMMENT CONTROLLER CALLED");
  console.log("Request params:", req.params);

  try {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        error: "You must be logged in to delete a comment",
      });
    }

    const postId = parseInt(req.params.postId);
    const commentId = parseInt(req.params.commentId);

    console.log(
      `📝 Attempting to delete comment ${commentId} from post ${postId}`
    );

    // Find post in database
    const post = await Post.findOne({ post_id: postId });
    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    if (!post.comments || !Array.isArray(post.comments)) {
      return res.status(404).json({
        success: false,
        error: "No comments found for this post",
      });
    }

    const commentIndex = post.comments.findIndex(
      (c) => c.comment_id === commentId
    );
    if (commentIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "Comment not found",
      });
    }

    const comment = post.comments[commentIndex];

    // Allow admins to delete any comment, or users to delete their own
    if (
      comment.user_id !== req.session.user.userId &&
      !req.session.user.isAdmin
    ) {
      return res.status(403).json({
        success: false,
        error: "You can only delete your own comments",
      });
    }

    // Remove the comment from the array
    post.comments.splice(commentIndex, 1);

    // Save to database
    await post.save();

    console.log(
      `✅ Comment ${commentId} from post ${postId} deleted by user ${req.session.user.username}`
    );

    res.json({
      success: true,
      commentId: commentId,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    console.error("❌ Delete comment error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to delete comment",
      details: error.message,
    });
  }
};

// Controller function to handle the '/discussion-page/:postId' route for a single post - updated
exports.postID = async (req, res) => {
  try {
    const postId = parseInt(req.params.postId);
    if (isNaN(postId)) {
      return res.status(400).render("discussion-page", {
        post: null,
        error: "Invalid post ID",
        user: req.session && req.session.user ? req.session.user : null,
      });
    }

    // Load users from database
    const users = await loadUsersFromDatabase();

    // Fetch post from database
    const post = await Post.findOne({ post_id: postId }).exec();
    if (!post) {
      return res.status(404).render("discussion-page", {
        post: null,
        error: "Post not found",
        user: req.session && req.session.user ? req.session.user : null,
      });
    }

    console.log('Single post data:', post); // Debug log

    const category = post.category
      ? {
        name:
          post.category.charAt(0).toUpperCase() +
          post.category.slice(1).replace("-", " "),
        slug: post.category,
        icon: getCategoryIcon(post.category),
        color: getCategoryColor(post.category),
      }
      : getCategoryFromTitle(post.title);

    // Fix user matching for single post view using database users
    const postUser = await findUserById(post.user_id);

    const username = postUser && postUser.username
      ? `@${postUser.username}`
      : await generateDisplayUsername(post.user_id);
    const avatar = postUser && postUser.avatar ? postUser.avatar : getRandomAvatar();

    const rawCommentsSource = post.comments || [];
    const rawComments = Array.isArray(rawCommentsSource)
      ? rawCommentsSource
      : Object.values(rawCommentsSource);

    console.log("Raw comments for post", postId, ":", rawComments);

    // Sort comments by timestamp/created_date (newest first)
    const sortedComments = rawComments.sort((a, b) => {
      const dateA = new Date(a.timestamp || a.created_date || 0);
      const dateB = new Date(b.timestamp || b.created_date || 0);
      return dateB - dateA; // Descending order (newest first)
    });

    const enrichedComments = await Promise.all(sortedComments.map(async (comment) => {
      const timestamp =
        comment.timestamp || comment.created_date || new Date().toISOString();
      const userId = comment.user_id || comment.userId || "U2000";

      const commentUser = await findUserById(userId);
      const commentUsername =
        commentUser && commentUser.username
          ? `@${commentUser.username}`
          : await generateDisplayUsername(userId);
      const commentAvatar =
        commentUser && commentUser.avatar
          ? commentUser.avatar
          : getRandomAvatar();

      return {
        comment_id:
          comment.comment_id || `comment_${Date.now()}_${Math.random()}`,
        user_id: userId,
        userId: userId,
        parent_comment_id: comment.parent_comment_id || null,
        text:
          comment.comment_text ||
          comment.text ||
          comment.content ||
          comment.body ||
          "No comment text",
        timestamp,
        votes: comment.votes || [],
        voteCount: comment.votes ? comment.votes.length : 0,
        user: {
          username: commentUsername,
          avatar: commentAvatar,
        },
        timeAgo: getTimeAgo(timestamp),
        formattedDate: new Date(timestamp).toLocaleDateString(),
        replies: [],
      };
    }));

    // Build nested comment structure
    const commentMap = {};
    const topLevelComments = [];

    // First pass: create a map of all comments
    enrichedComments.forEach((comment) => {
      commentMap[comment.comment_id] = comment;
    });

    // Second pass: organize into nested structure
    enrichedComments.forEach((comment) => {
      if (comment.parent_comment_id && commentMap[comment.parent_comment_id]) {
        // This is a reply, add it to parent's replies array
        commentMap[comment.parent_comment_id].replies.push(comment);
      } else {
        // This is a top-level comment
        topLevelComments.push(comment);
      }
    });

    // Sort replies within each comment (newest first as well)
    topLevelComments.forEach((comment) => {
      if (comment.replies && comment.replies.length > 0) {
        comment.replies.sort((a, b) => {
          const dateA = new Date(a.timestamp);
          const dateB = new Date(b.timestamp);
          return dateB - dateA; // Descending order (newest first)
        });
      }
    });

    // Calculate comment counts
    const topLevelCount = topLevelComments.length;
    const totalWithReplies = enrichedComments.length;

    console.log("Calculated comment counts:", {
      topLevelCount,
      totalWithReplies,
      totalEnriched: enrichedComments.length,
    });

    const enrichedPost = {
      postId: post.post_id,
      userId: post.user_id,
      title: post.title || 'Untitled Post',
      body: post.body || 'No content available',
      images: post.images || [],
      createdAt: post.created_date,
      comments: topLevelComments,
      votes: post.votes || [],
      voteCount: post.votes ? post.votes.length : 0,
      user: {
        username,
        avatar: avatar,
        userId: post.user_id,
      },
      category,
      timeAgo: getTimeAgo(post.created_date || new Date()),
      formattedDate: new Date(post.created_date || new Date()).toLocaleDateString(),
      enrichedComments: topLevelComments,
      commentCount: topLevelCount,
      totalCommentCount: totalWithReplies,
    };

    console.log(`🔍 Serving post ${postId}:`, {
      title: enrichedPost.title,
      username: enrichedPost.user.username,
      commentCount: enrichedPost.commentCount,
      totalComments: enrichedPost.totalCommentCount,
      voteCount: enrichedPost.voteCount,
    });

    res.render("discussion-page", {
      post: enrichedPost,
      error: null,
      user: req.session && req.session.user ? req.session.user : null,
    });
  } catch (error) {
    console.error("❌ Error serving single post:", error);
    res.status(500).render("discussion-page", {
      post: null,
      error: "Internal server error",
      user: req.session && req.session.user ? req.session.user : null,
    });
  }
};

// Controller function to handle the '/api/vote' route - Updated for database persistence
exports.postVote = async (req, res) => {
  try {
    const { postId, commentId, action } = req.body;

    console.log("Vote request received:", { postId, commentId, action });

    if (!postId || !action) {
      return res.status(400).json({
        success: false,
        error: "Post ID and action are required",
      });
    }

    if (!["like", "unlike"].includes(action)) {
      return res.status(400).json({
        success: false,
        error: 'Action must be "like" or "unlike"',
      });
    }

    // Get user ID from session - require authentication
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        success: false,
        error: "You must be logged in to vote",
      });
    }

    const userId = req.session.user.userId;

    // Find the post
    const post = await Post.findOne({ post_id: parseInt(postId) });
    if (!post) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    let voteTarget, voteArray, targetName;

    if (commentId) {
      // Voting on a comment
      const comment = post.comments.find(c => c.comment_id === parseInt(commentId));
      if (!comment) {
        return res.status(404).json({
          success: false,
          error: "Comment not found",
        });
      }
      voteTarget = comment;
      voteArray = comment.votes || [];
      targetName = "comment";
    } else {
      // Voting on the post
      voteTarget = post;
      voteArray = post.votes || [];
      targetName = "post";
    }

    // Initialize votes array if it doesn't exist
    if (!voteArray) {
      voteArray = [];
    }

    // Check if user has already voted
    const existingVoteIndex = voteArray.findIndex(vote => vote.userId === userId);
    const hasVoted = existingVoteIndex !== -1;

    if (action === "like") {
      if (!hasVoted) {
        // Add new vote
        voteArray.push({
          userId: userId,
          timestamp: new Date()
        });
      }
    } else if (action === "unlike") {
      if (hasVoted) {
        // Remove existing vote
        voteArray.splice(existingVoteIndex, 1);
      }
    }

    // Update the vote array and count
    voteTarget.votes = voteArray;
    voteTarget.voteCount = voteArray.length;

    // Save to database
    await post.save();

    const responseData = {
      success: true,
      type: targetName,
      itemId: commentId || postId,
      count: voteArray.length,
      hasVoted: voteArray.some(vote => vote.userId === userId),
      action: action,
    };

    console.log("Vote processed and saved to database:", responseData);

    res.json(responseData);
  } catch (error) {
    console.error("Vote processing error:", error);
    res.status(500).json({
      success: false,
      error: "Internal server error",
      details: error.message,
    });
  }
};

// Controller function to handle the '/api/post/:postId/votes' route - Updated for database
exports.exclusiveVote = async (req, res) => {
  try {
    const { postId } = req.params;

    const post = await Post.findOne({ post_id: parseInt(postId) });
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    const userId = req.session?.user?.userId;
    const result = {
      post: { count: 0, hasVoted: false },
      comments: {},
    };

    // Check post votes
    if (post.votes && Array.isArray(post.votes)) {
      result.post = {
        count: post.votes.length,
        hasVoted: userId ? post.votes.some(vote => vote.userId === userId) : false,
      };
    }

    // Check comment votes
    if (post.comments && Array.isArray(post.comments)) {
      post.comments.forEach(comment => {
        if (comment.votes && Array.isArray(comment.votes)) {
          result.comments[`comment_${comment.comment_id}`] = {
            count: comment.votes.length,
            hasVoted: userId ? comment.votes.some(vote => vote.userId === userId) : false,
          };
        }
      });
    }

    console.log(`Fetched votes for post ${postId} from database:`, {
      postVotes: result.post.count,
      commentVotes: Object.keys(result.comments).length,
    });

    res.json(result);
  } catch (error) {
    console.error("Get post votes error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Controller function to add a comment to a post - updated to use database users
exports.addForumComment = async (req, res) => {
  try {
    const postId = parseInt(req.params.postId);
    const { commentText, parentCommentId } = req.body;
    const userId = req.session?.user?.userId;

    // Validation
    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (!commentText || commentText.trim() === "") {
      return res.status(400).json({ error: "Comment text is required" });
    }

    // Find the post in database
    const post = await Post.findOne({ post_id: postId });
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    // Initialize comments array if it doesn't exist
    if (!post.comments) {
      post.comments = [];
    }

    // Generate new comment ID
    const allPosts = await Post.find({});
    let maxCommentId = 0;
    allPosts.forEach((p) => {
      if (p.comments && Array.isArray(p.comments)) {
        p.comments.forEach((c) => {
          if (c.comment_id > maxCommentId) {
            maxCommentId = c.comment_id;
          }
        });
      }
    });
    const newCommentId = maxCommentId + 1;

    // Create new comment
    const newComment = {
      comment_id: newCommentId,
      post_id: postId,
      user_id: userId,
      comment_text: commentText.trim(),
      timestamp: new Date(),
    };

    // Add parent_comment_id if this is a reply
    if (parentCommentId) {
      newComment.parent_comment_id = parseInt(parentCommentId);
    }

    // Add comment to post and save
    post.comments.push(newComment);
    await post.save();

    // Get user info from database for the response
    const user = await findUserById(userId);
    const userInfo = {
      userId: userId,
      username: user?.username || "Unknown",
      avatar: user?.avatar || getRandomAvatar(),
    };

    res.json({
      success: true,
      message: "Comment added successfully",
      comment: {
        ...newComment,
        user: userInfo,
      },
    });
  } catch (error) {
    console.error("❌ Error adding comment:", error);
    res
      .status(500)
      .json({ error: "Internal server error", details: error.message });
  }
};

// Controller function to search posts - updated to handle wildcard user searches
exports.searchPosts = async (req, res) => {
  try {
    const { q, category, user, sort } = req.query;

    console.log('🔍 Search request:', { q, category, user, sort });

    // Handle wildcard search for user posts
    if (q === '*' && user && user !== 'all') {
      // This is a search for all posts by a specific user
      let searchQuery = { user_id: user };

      // Add category filter if specified
      if (category && category !== 'all') {
        searchQuery.category = category;
      }

      console.log('📋 MongoDB user query:', JSON.stringify(searchQuery, null, 2));

      // Determine sort order
      let sortQuery = { created_date: -1 }; // default: newest first
      if (sort === 'oldest') {
        sortQuery = { created_date: 1 };
      }

      // Execute search
      const posts = await Post.find(searchQuery)
        .sort(sortQuery)
        .limit(50)
        .exec();

      console.log(`📊 Found ${posts.length} posts by user ${user}`);

      // Enrich posts with user info from database
      const enrichedPosts = await Promise.all(posts.map(async (post) => {
        const category = post.category
          ? {
            name: post.category.charAt(0).toUpperCase() + post.category.slice(1).replace("-", " "),
            slug: post.category,
            icon: getCategoryIcon(post.category),
            color: getCategoryColor(post.category),
          }
          : getCategoryFromTitle(post.title);

        const user = await findUserById(post.user_id);

        const username = user && user.username
          ? `@${user.username}`
          : await generateDisplayUsername(post.user_id);
        const avatar = user && user.avatar ? user.avatar : getRandomAvatar();

        const excerpt = post.body && post.body.length > 150
          ? post.body.substring(0, 150) + "..."
          : post.body || 'No content available';

        return {
          postId: post.post_id,
          userId: post.user_id,
          title: post.title,
          highlightedTitle: post.title, // No highlighting for user search
          body: post.body,
          excerpt: excerpt,
          highlightedExcerpt: excerpt, // No highlighting for user search
          images: post.images || [],
          createdAt: post.created_date,
          comments: post.comments || [],
          user: {
            username: username,
            avatar: avatar,
            userId: post.user_id,
          },
          category: category,
          timeAgo: getTimeAgo(post.created_date || new Date()),
          commentCount: post.comments ? post.comments.length : 0,
          formattedDate: new Date(post.created_date || new Date()).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          }),
        };
      }));

      return res.json({
        success: true,
        query: `Posts by user ${user}`,
        totalResults: posts.length,
        posts: enrichedPosts,
        filters: {
          category: category || 'all',
          user: user,
          sort: sort || 'newest'
        }
      });
    }

    // Regular search functionality
    if (!q || q.trim().length === 0) {
      return res.json({
        success: false,
        error: "Search query is required"
      });
    }

    // Load users from database
    const users = await loadUsersFromDatabase();

    const searchTerm = q.trim();

    // Build search query
    let searchQuery = {
      $or: [
        { title: { $regex: searchTerm, $options: 'i' } },
        { body: { $regex: searchTerm, $options: 'i' } }
      ]
    };

    // Add category filter if specified
    if (category && category !== 'all') {
      searchQuery.category = category;
    }

    // Add user filter if specified
    if (user && user !== 'all') {
      if (user === 'me' && req.session?.user?.userId) {
        searchQuery.user_id = req.session.user.userId;
      } else {
        searchQuery.user_id = user;
      }
    }

    // Determine sort order
    let sortQuery = { created_date: -1 }; // default: newest first
    if (sort === 'oldest') {
      sortQuery = { created_date: 1 };
    } else if (sort === 'popular') {
      // For now, sort by comment count (you can enhance this with actual like counts)
      sortQuery = { created_date: -1 }; // fallback to newest
    }

    console.log('📋 MongoDB query:', JSON.stringify(searchQuery, null, 2));

    // Execute search
    const posts = await Post.find(searchQuery)
      .sort(sortQuery)
      .limit(50)
      .exec();

    console.log(`📊 Found ${posts.length} matching posts`);

    // Enrich posts with user info from database
    const enrichedPosts = await Promise.all(posts.map(async (post) => {
      const category = post.category
        ? {
          name: post.category.charAt(0).toUpperCase() + post.category.slice(1).replace("-", " "),
          slug: post.category,
          icon: getCategoryIcon(post.category),
          color: getCategoryColor(post.category),
        }
        : getCategoryFromTitle(post.title);

      const user = await findUserById(post.user_id);

      const username = user && user.username
        ? `@${user.username}`
        : await generateDisplayUsername(post.user_id);
      const avatar = user && user.avatar ? user.avatar : getRandomAvatar();

      // Highlight search term in title and excerpt
      const highlightedTitle = post.title.replace(
        new RegExp(`(${searchTerm})`, 'gi'),
        '<mark>$1</mark>'
      );

      const excerpt = post.body && post.body.length > 150
        ? post.body.substring(0, 150) + "..."
        : post.body || 'No content available';

      const highlightedExcerpt = excerpt.replace(
        new RegExp(`(${searchTerm})`, 'gi'),
        '<mark>$1</mark>'
      );

      return {
        postId: post.post_id,
        userId: post.user_id,
        title: post.title,
        highlightedTitle: highlightedTitle,
        body: post.body,
        excerpt: excerpt,
        highlightedExcerpt: highlightedExcerpt,
        images: post.images || [],
        createdAt: post.created_date,
        comments: post.comments || [],
        user: {
          username: username,
          avatar: avatar,
          userId: post.user_id,
        },
        category: category,
        timeAgo: getTimeAgo(post.created_date || new Date()),
        commentCount: post.comments ? post.comments.length : 0,
        formattedDate: new Date(post.created_date || new Date()).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
      };
    }));

    res.json({
      success: true,
      query: searchTerm,
      totalResults: posts.length,
      posts: enrichedPosts,
      filters: {
        category: category || 'all',
        user: user || 'all',
        sort: sort || 'newest'
      }
    });

  } catch (error) {
    console.error("❌ Search error:", error);
    res.status(500).json({
      success: false,
      error: "Search failed",
      details: error.message
    });
  }
};

// Controller function to serve posts data via API /api/posts
exports.apiPost = async (req, res) => {
  try {
    console.log("📂 Fetching posts from database via API...");

    const posts = await Post.find({}).sort({ created_date: -1 });
    console.log(`✅ Serving ${posts.length} posts via API from database`);

    res.json(posts);
  } catch (error) {
    console.error("❌ Error fetching posts from database:", error);
    res.status(500).json({
      error: "Failed to load posts data",
      details: error.message
    });
  }
};
