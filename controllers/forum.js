const path = require("path");
const fs = require("fs");

// Load data
let postsData = [];
let usersData = [];

// try {
//   const postsPath = "./data/posts.json";
//   postsData = JSON.parse(fs.readFileSync(postsPath, "utf8"));
//   console.log(`✅ Loaded ${postsData.length} posts from posts.json`);
// } catch (error) {
//   console.error("❌ Error loading posts.json:", error);
//   postsData = [];
// }

try {
  const usersPath = "./data/users.json";
  if (fs.existsSync(usersPath)) {
    usersData = JSON.parse(fs.readFileSync(usersPath, "utf8"));
    console.log(`✅ Loaded ${usersData.length} users from users.json`);
  } else {
    console.log("📝 No users.json found, creating empty users array");
    usersData = [];
  }
} catch (error) {
  console.error("❌ Error loading users.json:", error);
  usersData = [];
}

// Helper function to save posts data
function savePostsData() {
  try {
    const postsPath = "./data/posts.json";
    fs.writeFileSync(postsPath, JSON.stringify(postsData, null, 2));
    console.log("✅ Posts data saved successfully");
    return true;
  } catch (error) {
    console.error("❌ Error saving posts data:", error);
    return false;
  }
}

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

// Helper function to generate display username from user_id
function generateDisplayUsername(userId) {
  const user = usersData.find((u) => u.userId === userId);

  if (user && user.username) {
    return `@${user.username}`;
  }

  return `@User${userId}`;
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

// Controller function to handle the '/forum' route
exports.getForum = (req, res) => {
  try {
    const sortedPosts = [...postsData]
      .sort((a, b) => {
        const dateA = new Date(a.created_date);
        const dateB = new Date(b.created_date);
        return dateB - dateA;
      })
      .slice(0, 20);

    console.log(
      `📅 Posts sorted by date. First post date: ${
        sortedPosts[0]?.created_date
      }, Last post date: ${sortedPosts[sortedPosts.length - 1]?.created_date}`
    );

    const enrichedPosts = sortedPosts.map((post) => {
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

      const user = usersData.find((u) => u.userId === post.user_id);
      const username =
        user && user.username
          ? `@${user.username}`
          : generateDisplayUsername(post.user_id);
      const avatar = user && user.avatar ? user.avatar : getRandomAvatar();

      return {
        postId: post.post_id,
        userId: post.user_id,
        title: post.title,
        body: post.body,
        images: post.images || [],
        createdAt: post.created_date,
        comments: post.comments || [],
        user: {
          username: username,
          avatar: avatar,
          userId: post.user_id,
        },
        category: category,
        timeAgo: getTimeAgo(post.created_date),
        commentCount: post.comments ? post.comments.length : 0,
        formattedDate: new Date(post.created_date).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
        excerpt:
          post.body && post.body.length > 150
            ? post.body.substring(0, 150) + "..."
            : post.body,
      };
    });

    console.log(
      `🚀 Serving ${enrichedPosts.length} posts to forum (sorted by date, newest first)`
    );

    res.render("discussion-forum-page", {
      posts: enrichedPosts,
      totalPosts: postsData.length,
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

    const maxPostId =
      postsData.length > 0
        ? Math.max(...postsData.map((p) => p.post_id || 0))
        : 0;
    const newPostId = maxPostId + 1;

    const newPost = {
      post_id: newPostId,
      user_id: req.session.user.userId,
      title: title.trim(),
      body: body.trim(),
      category: category || "general",
      created_date: new Date().toISOString(),
      images: [],
      comments: [],
    };

    postsData.unshift(newPost);

    const saved = savePostsData();

    if (!saved) {
      return res.status(500).json({
        success: false,
        error: "Failed to save post",
      });
    }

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

    const postIndex = postsData.findIndex((p) => p.post_id === postId);
    if (postIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    const post = postsData[postIndex];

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
    post.updated_date = new Date().toISOString();

    const saved = savePostsData();

    if (!saved) {
      return res.status(500).json({
        success: false,
        error: "Failed to save post updates",
      });
    }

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

    const postIndex = postsData.findIndex((p) => p.post_id === postId);
    if (postIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    const post = postsData[postIndex];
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
    comment.updated_date = new Date().toISOString();

    const saved = savePostsData();

    if (!saved) {
      return res.status(500).json({
        success: false,
        error: "Failed to save comment updates",
      });
    }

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

    const postIndex = postsData.findIndex((p) => p.post_id === postId);
    console.log("Post index found:", postIndex);

    if (postIndex === -1) {
      console.log("❌ Post not found");
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    const post = postsData[postIndex];
    console.log("Post user_id:", post.user_id);
    console.log("Session user userId:", req.session.user.userId);
    console.log("Session user isAdmin:", req.session.user.isAdmin);

    // Allow admins to delete any post, or users to delete their own
    if (post.user_id !== req.session.user.userId && !req.session.user.isAdmin) {
      console.log("❌ User does not own post and is not admin");
      return res.status(403).json({
        success: false,
        error: "You can only delete your own posts",
      });
    }

    const postTitle = post.title;

    postsData.splice(postIndex, 1);
    console.log("✅ Post removed from array");

    const saved = savePostsData();

    if (!saved) {
      console.log("❌ Failed to save");
      return res.status(500).json({
        success: false,
        error: "Failed to delete post",
      });
    }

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

    const postIndex = postsData.findIndex((p) => p.post_id === postId);
    if (postIndex === -1) {
      return res.status(404).json({
        success: false,
        error: "Post not found",
      });
    }

    const post = postsData[postIndex];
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

    // Remove the comment
    post.comments.splice(commentIndex, 1);

    const saved = savePostsData();

    if (!saved) {
      return res.status(500).json({
        success: false,
        error: "Failed to delete comment",
      });
    }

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

// Controller function to handle the '/discussion-page/:postId' route for a single post
exports.postID = (req, res) => {
  try {
    const postId = parseInt(req.params.postId);
    if (isNaN(postId)) {
      return res.status(400).render("discussion-page", {
        post: null,
        error: "Invalid post ID",
        user: req.session && req.session.user ? req.session.user : null,
      });
    }

    const post = postsData.find((p) => p.post_id === postId);
    if (!post) {
      return res.status(404).render("discussion-page", {
        post: null,
        error: "Post not found",
        user: req.session && req.session.user ? req.session.user : null,
      });
    }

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

    const postUser = usersData.find((u) => u.user_id === post.user_id);
    const username =
      postUser && postUser.username
        ? `@${postUser.username}`
        : generateDisplayUsername(post.user_id);
    const avatar =
      postUser && postUser.avatar ? postUser.avatar : getRandomAvatar();

    const rawCommentsSource = post.comments || [];
    const rawComments = Array.isArray(rawCommentsSource)
      ? rawCommentsSource
      : Object.values(rawCommentsSource);

    console.log("Raw comments for post", postId, ":", rawComments);

    const enrichedComments = rawComments.map((comment) => {
      const timestamp =
        comment.timestamp || comment.created_date || new Date().toISOString();
      const userId = comment.user_id || comment.userId || "U2000";

      const commentUser = usersData.find((u) => u.userId === userId);
      const commentUsername =
        commentUser && commentUser.username
          ? `@${commentUser.username}`
          : generateDisplayUsername(userId);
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
        user: {
          username: commentUsername,
          avatar: commentAvatar,
        },
        timeAgo: getTimeAgo(timestamp),
        formattedDate: new Date(timestamp).toLocaleDateString(),
        replies: [],
      };
    });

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
      title: post.title,
      body: post.body,
      images: post.images || [],
      createdAt: post.created_date,
      comments: topLevelComments,
      user: {
        username,
        avatar: avatar,
        userId: post.user_id,
      },
      category,
      timeAgo: getTimeAgo(post.created_date),
      formattedDate: new Date(post.created_date).toLocaleDateString(),
      enrichedComments: topLevelComments,
      commentCount: topLevelCount,
      totalCommentCount: totalWithReplies,
    };

    console.log(`🔍 Serving post ${postId}:`, {
      title: enrichedPost.title,
      username: enrichedPost.user.username,
      commentCount: enrichedPost.commentCount,
      totalComments: enrichedPost.totalCommentCount,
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

// Controller function to handle the '/api/vote' route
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

    if (!global.votes) {
      global.votes = {};
    }

    const voteKey = commentId ? `comment_${commentId}` : `post_${postId}`;

    const userId = req.ip || "anonymous";

    if (!global.votes[voteKey]) {
      global.votes[voteKey] = {
        count: 0,
        voters: new Set(),
      };
    }

    const voteData = global.votes[voteKey];
    const hasVoted = voteData.voters.has(userId);

    if (action === "like") {
      if (!hasVoted) {
        voteData.voters.add(userId);
        voteData.count++;
      }
    } else if (action === "unlike") {
      if (hasVoted) {
        voteData.voters.delete(userId);
        voteData.count--;
      }
    }

    const responseData = {
      success: true,
      type: commentId ? "comment" : "post",
      itemId: commentId || postId,
      count: voteData.count,
      hasVoted: voteData.voters.has(userId),
      action: action,
    };

    console.log("Vote processed:", responseData);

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

// Controller function to handle the '/api/post/:postId/votes' route for specific post votes and its comments
exports.exclusiveVote = (req, res) => {
  try {
    const { postId } = req.params;

    if (!global.votes) {
      global.votes = {};
    }

    const userId = req.ip || "anonymous";
    const result = {
      post: { count: 0, hasVoted: false },
      comments: {},
    };

    const postVoteKey = `post_${postId}`;
    if (global.votes[postVoteKey]) {
      const postVoteData = global.votes[postVoteKey];
      result.post = {
        count: postVoteData.count,
        hasVoted: postVoteData.voters.has(userId),
      };
    }

    Object.keys(global.votes).forEach((key) => {
      if (key.startsWith("comment_")) {
        const voteData = global.votes[key];
        result.comments[key] = {
          count: voteData.count,
          hasVoted: voteData.voters.has(userId),
        };
      }
    });

    console.log(`Fetched votes for post ${postId}:`, {
      postVotes: result.post.count,
      commentVotes: Object.keys(result.comments).length,
    });

    res.json(result);
  } catch (error) {
    console.error("Get post votes error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

// Controller function to serve posts data via API /api/posts
exports.apiPost = (req, res) => {
  try {
    const postsPath = path.join(__dirname, "..", "data", "posts.json");
    console.log("📂 Reading posts from:", postsPath);

    if (!fs.existsSync(postsPath)) {
      console.error("❌ posts.json file not found at:", postsPath);
      return res.status(404).json({ error: "Posts file not found" });
    }

    const postsData = JSON.parse(fs.readFileSync(postsPath, "utf8"));
    console.log(`✅ Serving ${postsData.length} posts via API`);
    res.json(postsData);
  } catch (error) {
    console.error("❌ Error reading posts.json:", error);
    res
      .status(500)
      .json({ error: "Failed to load posts data", details: error.message });
  }
};

// Controller function to serve users data via API /api/users
exports.apiUser = (req, res) => {
  try {
    const usersPath = path.join(__dirname, "..", "data", "users.json");
    console.log("📂 Reading users from:", usersPath);

    if (!fs.existsSync(usersPath)) {
      console.error("❌ users.json file not found at:", usersPath);
      return res.status(404).json({ error: "Users file not found" });
    }

    const usersData = JSON.parse(fs.readFileSync(usersPath, "utf8"));

    // Return only necessary user data (username, userId) for search purposes
    const usersForSearch = usersData.map((user) => ({
      userId: user.userId,
      username: user.username,
    }));

    console.log(`✅ Serving ${usersForSearch.length} users for search`);
    res.json(usersForSearch);
  } catch (error) {
    console.error("❌ Error serving users data:", error);
    res
      .status(500)
      .json({ error: "Failed to load users data", details: error.message });
  }
};

// Controller function to add a comment to a post
exports.addForumComment = (req, res) => {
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

    // Find the post
    const post = postsData.find((p) => p.post_id === postId);
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    // Initialize comments array if it doesn't exist
    if (!post.comments) {
      post.comments = [];
    }

    // Generate new comment ID (find max comment_id and add 1)
    let maxCommentId = 0;
    postsData.forEach((p) => {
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
      timestamp: new Date().toISOString(),
    };

    // Add parent_comment_id if this is a reply
    if (parentCommentId) {
      newComment.parent_comment_id = parseInt(parentCommentId);
    }

    // Add comment to post
    post.comments.push(newComment);

    // Save to posts.json
    if (savePostsData()) {
      // Get user info for the response
      const user = usersData.find((u) => u.userId === userId);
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
    } else {
      res.status(500).json({ error: "Failed to save comment" });
    }
  } catch (error) {
    console.error("❌ Error adding comment:", error);
    res
      .status(500)
      .json({ error: "Internal server error", details: error.message });
  }
};
