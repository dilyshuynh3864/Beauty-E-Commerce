const path = require("path");
const fs = require("fs");
const { Product } = require("../db/product");
const { Review } = require("../db/review");
const User = require("../db/user");

// Controller function to handle the '/review' route
exports.getReviewPage = async (req, res) => {
  try {
    const productId = req.query?.id;

    // Load all products and reviews from MongoDB
    console.log("🔍 getReviewPage: Loading products...");
    const products = await Product.find({});
    console.log(`📦 getReviewPage: Found ${products.length} products`);

    console.log("🔍 getReviewPage: Loading reviews...");
    const allReviews = await Review.find({});
    console.log(`📝 getReviewPage: Found ${allReviews.length} reviews`);

    console.log(
      "🔍 getReviewPage: User model type:",
      typeof User,
      "User:",
      User ? "exists" : "undefined"
    );
    console.log("🔍 getReviewPage: User.find type:", typeof User?.find);

    const users = await User.find({});
    console.log(`👥 getReviewPage: Found ${users.length} users`);

    // If a specific product is requested, filter reviews for that product
    let reviews = allReviews;
    if (productId) {
      reviews = allReviews.filter((r) => r.productId === productId);
    }

    res.render("review-page", {
      products,
      reviews,
      users,
      user: req.session?.user || null,
    });
  } catch (error) {
    console.error("Error loading review page:", error);
    console.error("Error stack:", error.stack);
    res.status(500).render("error", { error: error.message });
  }
};

// Add a review/comment
exports.addReview = async (req, res) => {
  try {
    const { productId } = req.query;
    const { reviewText, rating } = req.body;

    console.log("🔍 addReview called with productId:", productId);
    console.log(
      "🔍 addReview form data - reviewText:",
      reviewText,
      "rating:",
      rating
    );

    // REQUIRE LOGIN to review
    if (!req.session || !req.session.user) {
      return res
        .status(401)
        .redirect(`/login?redirect=/review-page?id=${productId}`);
    }

    // Validate inputs
    if (!reviewText || reviewText.trim().length === 0) {
      return res.redirect(
        `/review-page?id=${productId}&error=Review+text+cannot+be+empty`
      );
    }

    if (!rating || rating < 1 || rating > 5) {
      return res.redirect(
        `/review-page?id=${productId}&error=Please+select+a+rating`
      );
    }

    if (!productId) {
      console.error("❌ ERROR: productId is missing!");
      return res.redirect(`/review?error=Product+not+found`);
    }

    const userId = req.session.user.id;

    // Create new review in MongoDB
    const newReview = new Review({
      reviewId: `R${Date.now()}`,
      productId: productId,
      userId: userId,
      rating: parseInt(rating),
      reviewText: reviewText.trim(),
      photos: [],
      timestamp: new Date(),
    });

    await newReview.save();

    console.log(`✅ Review added for product ${productId} by user ${userId}`);
    res.redirect(`/review?id=${productId}`);
  } catch (error) {
    console.error("❌ Error adding review:", error);
    res.status(500).render("error", {
      message: "An error occurred while posting your review.",
      error: error.message,
    });
  }
};

// Edit a review/comment
exports.editReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { productId } = req.query;
    const { reviewText, rating } = req.body;

    // REQUIRE LOGIN to edit
    if (!req.session || !req.session.user) {
      return res
        .status(401)
        .redirect(`/login?redirect=/review-page?id=${productId}`);
    }

    // Validate inputs
    if (!reviewText || reviewText.trim().length === 0) {
      return res.redirect(
        `/review-page?id=${productId}&error=Review+text+cannot+be+empty`
      );
    }

    if (!rating || rating < 1 || rating > 5) {
      return res.redirect(
        `/review-page?id=${productId}&error=Please+select+a+rating`
      );
    }

    // Find review in MongoDB
    const review = await Review.findOne({ reviewId });

    if (!review) {
      return res.status(404).render("error", { message: "Review not found" });
    }

    const currentUserId = req.session.user.id;

    // Check authorization: admin can edit any review, users can only edit their own
    if (review.userId !== currentUserId && !req.session.user.isAdmin) {
      return res
        .status(403)
        .render("error", { message: "You can only edit your own reviews" });
    }

    // Update review
    review.reviewText = reviewText.trim();
    review.rating = parseInt(rating);
    review.timestamp = new Date();

    await review.save();
    console.log(`✅ Review ${reviewId} edited by user ${currentUserId}`);
    res.redirect(`/review-page?id=${productId}`);
  } catch (error) {
    console.error("❌ Error editing review:", error);
    res.status(500).render("error", {
      message: "An error occurred while editing your review.",
      error: error.message,
    });
  }
};

// Delete a review/comment
exports.deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { productId } = req.query;

    // REQUIRE LOGIN to delete
    if (!req.session || !req.session.user) {
      return res
        .status(401)
        .redirect(`/login?redirect=/review-page?id=${productId}`);
    }

    // Find review in MongoDB
    const review = await Review.findOne({ reviewId });

    if (!review) {
      return res.status(404).render("error", { message: "Review not found" });
    }

    const currentUserId = req.session.user.id;

    // Check authorization: admin can delete any review, users can only delete their own
    if (review.userId !== currentUserId && !req.session.user.isAdmin) {
      return res
        .status(403)
        .render("error", { message: "You can only delete your own reviews" });
    }

    // Delete review from MongoDB
    await Review.findOneAndDelete({ reviewId });

    console.log(`✅ Review ${reviewId} deleted by user ${currentUserId}`);
    res.redirect(`/review-page?id=${productId}`);
  } catch (error) {
    console.error("❌ Error deleting review:", error);
    res.status(500).render("error", {
      message: "An error occurred while deleting your review.",
      error: error.message,
    });
  }
};

// Controller function to handle the '/' route for home page
exports.getHome = async (req, res) => {
  try {
    const products = await Product.find({});
    console.log("Rendering home-page with products:", products.length);
    res.render("home-page", { products, user: req.session?.user || null });
  } catch (error) {
    console.error("Error loading products:", error);
    res.status(500).render("error", { error: error.message });
  }
};
