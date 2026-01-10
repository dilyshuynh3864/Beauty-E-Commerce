var express = require("express");
var router = express.Router();
const fs = require("fs");
const path = require("path");
const multer = require("multer");

// Configure multer for blog image uploads
const blogImageStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../public/uploads/blog');
    // Ensure directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp and original extension
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'blog-' + uniqueSuffix + ext);
  }
});

// File filter for images only
const imageFileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'), false);
  }
};

const uploadBlogImage = multer({
  storage: blogImageStorage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max file size
  }
});

// Import forum controllers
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
  loadMorePosts, 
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
  verifyResetCode,
  authStatus,
  requireAdmin,
  checkEmailExists, // Add this new controller
} = require("../controllers/login");

// Import admin controllers
const {
  getAdminDashboard,
  getUserManagementPage,
  searchUsers,
  updateUserStatus,
  deleteUser,
  getUserDetails,
  getStatistics,
} = require("../controllers/admin");

// Import user controller
const {
  getAllUsers,
  getUserById,
  searchUsers: searchUsersController,
  getUserProfile,
  updateUserProfile,
  getUserStats,
  addPaymentCard,
  deletePaymentCard,
  editPaymentCard,
  addAddress,
  deleteAddress,
  editAddress,
} = require("../controllers/user");

// Import other controllers
const {
  getCart,
  getPurchase,
  cartUpdate,
  deleteCartItem,
  deleteSelectedCartItems,
  addToCart,
  clearCart,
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
  restoreBlogPost,
  toggleLike,
  getLikeStatus,
  searchBlogPosts,
  voteComment,
  addReply,
  getCommentVotes,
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
  getAddProduct,
  addProduct,
  getEditProduct,
  updateProduct,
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
// Admin main dashboard (overview only)
router.get("/admin", requireAdmin, getAdminDashboard);

// Admin user management page (dedicated user management)
router.get("/admin/users", requireAdmin, getUserManagementPage);

// Admin statistics API endpoint
router.get("/api/admin/statistics", requireAdmin, getStatistics);

// Admin user management API routes
router.get("/api/admin/users/search", requireAdmin, searchUsers);
router.get("/api/admin/users/:userId", requireAdmin, getUserDetails);
router.put("/api/admin/users/:userId/status", requireAdmin, updateUserStatus);
router.delete("/api/admin/users/:userId", requireAdmin, deleteUser);

// ===== USER API ROUTES =====
// User management routes - now using controller functions
router.get("/api/users", getAllUsers);
router.get("/api/users/profile", getUserProfile);
router.put("/api/users/profile", updateUserProfile);
router.get("/api/users/stats/:userId", getUserStats);

// API route for user search - updated to use controller
router.get("/api/users/search/:query", searchUsersController);

// Get specific user by ID (must be after search route)
router.get("/api/users/:userId", getUserById);

// Blog routes
router.get("/blog-profiles", getBlogProfiles);
router.get("/blog-page/:authorId", getBlogPage);
router.get("/blog-content/:postId", getBlogContent);
router.post("/blog-content/:postId/comment", addComment);
// Reply route must come before edit/delete routes (more specific path)
router.post("/blog-content/:postId/comment/:parentCommentId/reply", addReply);
router.post("/blog-content/:postId/comment/:commentId/edit", editComment);
router.post("/blog-content/:postId/comment/:commentId/delete", deleteComment);

// Blog comment vote routes
router.post("/api/blog-posts/:postId/comment/:commentId/vote", voteComment);
router.get("/api/blog-posts/:postId/comment/:commentId/votes", getCommentVotes);

// Blog search API route (filtering and sorting)
router.get("/api/blog-posts/search", searchBlogPosts);

// Admin product routes
router.get("/add-product", requireAdmin, getAddProduct);
router.post("/api/product/add", requireAdmin, addProduct);
router.get("/edit-product", requireAdmin, getEditProduct);
router.post("/api/product/update", requireAdmin, updateProduct);

// Admin blog routes (separate from user management)
router.get("/admin/blog", requireAdmin, getBlogAdminDashboard);
router.post("/api/blog-posts", requireAdmin, uploadBlogImage.single('featuredImageFile'), createBlogPost);
router.put("/api/blog-posts/:postId", requireAdmin, uploadBlogImage.single('featuredImageFile'), updateBlogPost);
router.put("/api/blog-posts/:postId/restore", requireAdmin, restoreBlogPost);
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

// API route to load more posts - add this route
router.get("/api/posts/load-more", loadMorePosts);

// API route to serve posts
router.get("/api/posts", apiPost);

// API route to serve paginated products (used by frontend product listing and search)
router.get("/api/products", getPaginatedProducts);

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
router.post("/cart/clear", clearCart);

// Product routes
router.post("/api/product/delete", deleteProduct);

// Other API routes
router.get("/api/check-username", checkUsernameAvailability);
router.get("/api/check-email", checkEmailExists); // Add this new route
router.post("/api/verify-password", verifyCurrentPassword);
router.post("/api/change-password", changePassword);

// Password verification API route
router.post('/api/verify-current-password', verifyCurrentPassword);

// Change password API route  
router.post('/api/change-password', changePassword);

// Authentication routes
router.get("/login", login);
router.post("/login", authenticateLogin);
router.get("/create-account", createAccount);
router.post("/create-account", processRegistration); // This handles both regular form and AJAX requests
router.post("/logout", logout);

// Protected routes
router.get("/account", getAccount);
router.post("/account/add-card", requireAuth, addPaymentCard);
router.post("/account/delete-card", requireAuth, deletePaymentCard);
router.post("/account/edit-card", requireAuth, editPaymentCard);
router.post("/account/add-address", requireAuth, addAddress);
router.post("/account/delete-address", requireAuth, deleteAddress);
router.post("/account/edit-address", requireAuth, editAddress);

// Forgot Password routes
router.get("/forgot-password", forgotPassword);
router.post("/forgot-password", processForgotPassword);

// Reset Password routes
router.get("/reset-password", resetPassword);
router.post("/reset-password", processResetPassword);
router.post("/verify-reset-code", verifyResetCode);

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

// Temporary debug route to inspect the current user's cart and product matching
router.get('/debug/cart', async (req, res) => {
  try {
    const user = req.session && req.session.user;
    if (!user) return res.json({ error: 'Not authenticated' });

    const userId = user.userId || user.id;
    const Cart = require('../db/cart');
    const Product = require('../db/product');

    const userCart = (await Cart.findOne({ user_id: userId })) || { items: [] };
    const productIds = (userCart.items || []).map(i => i.product_id).filter(Boolean);

    const mongoose = require('mongoose');
    const objectIds = productIds.filter(id => mongoose.Types.ObjectId.isValid(id)).map(id => mongoose.Types.ObjectId(id));

    const productQuery = [];
    if (productIds.length > 0) productQuery.push({ productId: { $in: productIds } });
    if (objectIds.length > 0) productQuery.push({ _id: { $in: objectIds } });

    let foundProducts = [];
    if (productQuery.length > 0) {
      foundProducts = await Product.find({ $or: productQuery });
    }

    const foundSet = new Set();
    foundProducts.forEach(p => {
      if (p.productId) foundSet.add(String(p.productId));
      if (p._id) foundSet.add(String(p._id));
    });

    const missingProductIds = productIds.filter(pid => !foundSet.has(String(pid)));

    res.json({ userCart, productIds, foundProducts, missingProductIds });
  } catch (error) {
    res.json({ error: error.message });
  }
});

module.exports = router;
