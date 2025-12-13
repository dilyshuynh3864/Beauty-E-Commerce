var express = require("express");
var router = express.Router();
const {
  getHome,
  getCart,
  getPurhase,
  getForum,
  postID,
  postVote,
  exclusiveVote,
  login,
  authenticateLogin,
  createAccount,
  processRegistration,
  logout,
  getAccount,
  getReview,
  checkUsernameAvailability,
  forgotPassword,
  processForgotPassword,
  resetPassword,
  processResetPassword,
  getBlogProfiles,
  getBlogPage,
  getBlogContent,
  cartUpdate,
  deleteCartItem,
  deleteSelectedCartItems,
  getPaginatedProducts,
} = require("../controllers/index");

// Main routes
router.get("/", getHome);
router.get("/cart", getCart);
router.get("/forum", getForum);
router.get("/purchase", getPurhase);
router.get("/discussion-page/:postId", postID);

// Blog routes
router.get("/blog-profiles", getBlogProfiles);
router.get("/blog-page/:authorId", getBlogPage);
router.get("/blog-content/:postId", getBlogContent);

// API routes
router.get("/api/products", getPaginatedProducts);
router.post("/api/vote", postVote);
router.get("/api/post/:postId/votes", exclusiveVote);
router.get("/api/check-username", checkUsernameAvailability);
router.post("/api/cart/update", cartUpdate);
router.delete("/api/cart/item/:productId", deleteCartItem);
router.delete("/api/cart/selected", deleteSelectedCartItems);

// Authentication routes
router.get("/login", login);
router.post("/login", authenticateLogin);
router.get("/create-account", createAccount);
router.post("/create-account", processRegistration);
router.post("/logout", logout);

// Protected routes

// Review page route
router.get("/review", getReview);

router.get("/account", getAccount);

// Forgot Password routes
router.get("/forgot-password", forgotPassword);
router.post("/forgot-password", processForgotPassword);

// Reset Password routes
router.get("/reset-password", resetPassword);
router.post("/reset-password", processResetPassword);

module.exports = router;
