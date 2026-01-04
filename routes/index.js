var express = require("express");
var router = express.Router();
const fs = require("fs");
const path = require("path");

// Import forum controllers (now contains everything)
const {
  getForum,
  postID,
  postVote,
  exclusiveVote,
  createPost,
  updatePost,
  updateComment,
  deletePost,
  deleteForumComment,
  apiPost,
  apiUser,
  requireAuth,
  addForumComment,
  searchPosts,
} = require("../controllers/forum");

// Import login controllers
const {
  checkUsernameAvailability,
  verifyCurrentPassword,
  changePassword,
  login,
  authenticateLogin,
  createAccount,
  processRegistration,
  logout,
  getAccount,
  forgotPassword,
  processForgotPassword,
  resetPassword,
  processResetPassword,
  authStatus,
  requireAdmin,
} = require("../controllers/login");

// Import admin controllers
const {
  getAdminDashboard: getAdminUserDashboard,
  searchUsers,
  updateUserStatus,
  deleteUser,
  getUserDetails,
  getStatistics,
} = require("../controllers/admin");

// Import other controllers
const {
  getCart,
  getPurchase,
  cartUpdate,
  deleteCartItem,
  deleteSelectedCartItems,
  addToCart,
} = require("../controllers/cart");

const {
  getBlogProfiles,
  getBlogPage,
  getBlogContent,
  addComment,
  editComment,
  deleteComment,
  getSiteMap,
  getAdminDashboard: getBlogAdminDashboard,
  createBlogPost,
  updateBlogPost,
  deleteBlogPost,
  toggleLike,
  getLikeStatus,
  searchBlogPosts,
} = require("../controllers/blog");

const {
  getReviewPage,
  addReview,
  editReview,
  deleteReview,
} = require("../controllers/review");

const {
  getHome,
  deleteProduct,
  getPaginatedProducts,
} = require("../controllers/index");

// Main routes
router.get("/", getHome);
router.get("/review", getReviewPage);
router.get("/cart", getCart);
router.get("/forum", getForum);
router.get("/purchase", getPurchase);
router.get("/discussion-page/:postId", postID);
router.get("/sitemap", getSiteMap);

// ===== ADMIN ROUTES =====
// Admin user management dashboard
router.get("/admin", requireAdmin, getAdminUserDashboard);

// Admin statistics API endpoint
router.get("/api/admin/statistics", requireAdmin, getStatistics);

// Admin user management API routes
router.get("/api/admin/users/search", requireAdmin, searchUsers);
router.get("/api/admin/users/:userId", requireAdmin, getUserDetails);
router.put("/api/admin/users/:userId/status", requireAdmin, updateUserStatus);
router.delete("/api/admin/users/:userId", requireAdmin, deleteUser);

// User routes
router.use("/api/users", require("./user"));

// Blog routes
router.get("/blog-profiles", getBlogProfiles);
router.get("/blog-page/:authorId", getBlogPage);
router.get("/blog-content/:postId", getBlogContent);
router.post("/blog-content/:postId/comment", addComment);
router.post("/blog-content/:postId/comment/:commentId/edit", editComment);
router.post("/blog-content/:postId/comment/:commentId/delete", deleteComment);

// Blog search API route (filtering and sorting)
router.get("/api/blog-posts/search", searchBlogPosts);

// Admin blog routes (separate from user management)
router.get("/admin/blog", requireAdmin, getBlogAdminDashboard);
router.post("/api/blog-posts", requireAdmin, createBlogPost);
router.put("/api/blog-posts/:postId", requireAdmin, updateBlogPost);
router.delete("/api/blog-posts/:postId", requireAdmin, deleteBlogPost);

// Blog like routes
router.post("/api/blog-posts/:postId/like", toggleLike);
router.get("/api/blog-posts/:postId/like-status", getLikeStatus);

// Review/Comment routes for review page
router.post("/review-page/comment", addReview);
router.post("/review-page/comment/:reviewId/edit", editReview);
router.post("/review-page/comment/:reviewId/delete", deleteReview);

// ===== FORUM & API ROUTES =====
// Authentication check endpoint
router.get("/api/check-auth", authStatus);

// API route to search posts
router.get("/api/posts/search", searchPosts);

// API route to serve posts
router.get("/api/posts", apiPost);

// API route to serve paginated products (used by frontend product listing and search)
router.get("/api/products", getPaginatedProducts);

// API route to get users for search
router.get("/api/users", apiUser);

// API route for user search - now handled by a separate function in forum controller
router.get("/api/users/search/:query", async (req, res) => {
  try {
    const query = req.params.query;
    console.log("🔍 Searching users in database for:", query);

    if (!query || query.trim().length < 2) {
      return res.json({
        success: false,
        error: "Search query must be at least 2 characters long",
      });
    }

    const User = require("../db/user");
    // Search for users with username containing the query (case-insensitive)
    const users = await User.find({
      username: { $regex: query.trim(), $options: "i" },
    })
      .select("userId username avatar status")
      .limit(10)
      .exec();

    console.log(
      `📊 Found ${users.length} users matching "${query}" in database`
    );

    res.json({
      success: true,
      users: users.map((user) => ({
        userId: user.userId,
        username: user.username,
        avatar: user.avatar || "/images/user-ava-1.png",
        status: user.status || "active",
      })),
      query: query,
      total: users.length,
    });
  } catch (err) {
    console.error("❌ Error searching users in database:", err);
    res.status(500).json({
      success: false,
      error: "Failed to search users",
      details: err.message,
    });
  }
});

// POST endpoint for creating new posts
router.post("/api/posts", requireAuth, createPost);

// PUT endpoint for updating posts - MUST be before DELETE
router.put("/api/posts/:postId", requireAuth, updatePost);

// PUT endpoint for updating comments
router.put(
  "/api/posts/:postId/comments/:commentId",
  requireAuth,
  updateComment
);

// DELETE endpoint for deleting posts
router.delete("/api/posts/:postId", requireAuth, deletePost);

// DELETE endpoint for deleting forum comments
router.delete(
  "/api/posts/:postId/comments/:commentId",
  requireAuth,
  deleteForumComment
);

// Vote endpoints
router.post("/api/vote", postVote);
router.get("/api/post/:postId/votes", exclusiveVote);

// Comment endpoints
router.post("/api/posts/:postId/comments", requireAuth, addForumComment);

// Cart routes
router.post("/api/cart/add", addToCart);
router.post("/api/cart/update", cartUpdate);
router.delete("/api/cart/item/:productId", deleteCartItem);
router.delete("/api/cart/selected", deleteSelectedCartItems);

// Product routes
router.post("/api/product/delete", deleteProduct);

// Other API routes
router.get("/api/check-username", checkUsernameAvailability);
router.post("/api/verify-password", verifyCurrentPassword);
router.post("/api/change-password", changePassword);

// Authentication routes
router.get("/login", login);
router.post("/login", authenticateLogin);
router.get("/create-account", createAccount);
router.post("/create-account", processRegistration);
router.post("/logout", logout);

// Protected routes
router.get("/account", getAccount);

// Forgot Password routes
router.get("/forgot-password", forgotPassword);
router.post("/forgot-password", processForgotPassword);

// Reset Password routes
router.get("/reset-password", resetPassword);
router.post("/reset-password", processResetPassword);

// Temporary debug route - remove after fixing
router.get("/debug/posts", async (req, res) => {
  try {
    const Post = require("../db/post");
    const posts = await Post.find({}).limit(3);
    const users = require("../data/users.json");

    res.json({
      posts: posts,
      users: users.slice(0, 3),
      message: "Debug data - check user_id matching",
    });
  } catch (error) {
    res.json({ error: error.message });
  }
});

module.exports = router;
