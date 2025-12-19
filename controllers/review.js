const path = require("path");
const fs = require("fs");

// Helper functions to load and save reviews
function loadReviews() {
  const reviewsPath = path.join(__dirname, "../data/reviews.json");
  try {
    const data = fs.readFileSync(reviewsPath, "utf8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error loading reviews:", error);
    return [];
  }
}

function saveReviews(reviews) {
  const reviewsPath = path.join(__dirname, "../data/reviews.json");
  try {
    fs.writeFileSync(reviewsPath, JSON.stringify(reviews, null, 2));
    console.log("✅ Reviews saved successfully");
  } catch (error) {
    console.error("❌ Error saving reviews:", error);
  }
}

// Controller function to handle the '/review' route
exports.getReviewPage = (req, res) => {
  const productsPath = path.join(__dirname, "../data/products.json");
  const reviewsPath = path.join(__dirname, "../data/reviews.json");
  const usersPath = path.join(__dirname, "../data/users.json");

  fs.readFile(productsPath, "utf8", (err, productsData) => {
    if (err) {
      console.log("Error loading products:", err);
      return res.status(500).render("error", { error: err });
    }
    let products = [];
    try {
      products = JSON.parse(productsData);
    } catch (e) {
      console.log("Error parsing products:", e);
      return res.status(500).render("error", { error: e });
    }
    fs.readFile(reviewsPath, "utf8", (err, reviewsData) => {
      if (err) {
        console.log("Error loading reviews:", err);
        return res.status(500).render("error", { error: err });
      }
      let reviews = [];
      try {
        reviews = JSON.parse(reviewsData);
      } catch (e) {
        console.log("Error parsing reviews:", e);
        return res.status(500).render("error", { error: e });
      }
      fs.readFile(usersPath, "utf8", (err, usersData) => {
        if (err) {
          console.log("Error loading users:", err);
          return res.status(500).render("error", { error: err });
        }
        let users = [];
        try {
          users = JSON.parse(usersData);
        } catch (e) {
          console.log("Error parsing users:", e);
          return res.status(500).render("error", { error: e });
        }
        res.render("review-page", {
          products,
          reviews,
          users,
          user: req.session?.user || null,
        });
      });
    });
  });
};

// Add a review/comment
exports.addReview = (req, res) => {
  try {
    const { productId } = req.query;
    const { reviewText, rating } = req.body;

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

    const userId = req.session.user.id;

    // Create new review
    const newReview = {
      reviewId: `R${Date.now()}`,
      productId: productId,
      userId: userId,
      rating: parseInt(rating),
      reviewText: reviewText.trim(),
      photos: [],
      timestamp: new Date().toISOString(),
    };

    // Load reviews, add new one, and save
    const reviews = loadReviews();
    reviews.push(newReview);
    saveReviews(reviews);

    console.log(`✅ Review added for product ${productId} by user ${userId}`);
    res.redirect(`/review-page?id=${productId}`);
  } catch (error) {
    console.error("❌ Error adding review:", error);
    res.status(500).render("error", {
      message: "An error occurred while posting your review.",
      error: error.message,
    });
  }
};

// Edit a review/comment
exports.editReview = (req, res) => {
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

    // Load reviews
    const reviews = loadReviews();
    const reviewIndex = reviews.findIndex((r) => r.reviewId === reviewId);

    if (reviewIndex === -1) {
      return res.status(404).render("error", { message: "Review not found" });
    }

    const review = reviews[reviewIndex];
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
    review.timestamp = new Date().toISOString();

    saveReviews(reviews);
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
exports.deleteReview = (req, res) => {
  try {
    const { reviewId } = req.params;
    const { productId } = req.query;

    // REQUIRE LOGIN to delete
    if (!req.session || !req.session.user) {
      return res
        .status(401)
        .redirect(`/login?redirect=/review-page?id=${productId}`);
    }

    // Load reviews
    const reviews = loadReviews();
    const reviewIndex = reviews.findIndex((r) => r.reviewId === reviewId);

    if (reviewIndex === -1) {
      return res.status(404).render("error", { message: "Review not found" });
    }

    const review = reviews[reviewIndex];
    const currentUserId = req.session.user.id;

    // Check authorization: admin can delete any review, users can only delete their own
    if (review.userId !== currentUserId && !req.session.user.isAdmin) {
      return res
        .status(403)
        .render("error", { message: "You can only delete your own reviews" });
    }

    // Remove review
    reviews.splice(reviewIndex, 1);
    saveReviews(reviews);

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
exports.getHome = (req, res) => {
  const productsPath = path.join(__dirname, "../data/products.json");
  fs.readFile(productsPath, "utf8", (err, data) => {
    if (err) {
      console.log("Error loading products:", err);
      return res.status(500).render("error", { error: err });
    }
    let products = [];
    try {
      products = JSON.parse(data);
    } catch (e) {
      console.log("Error parsing products:", e);
      return res.status(500).render("error", { error: e });
    }
    console.log("Rendering home-page with products:", products.length);
    res.render("home-page", { products });
  });
};
