// Seed data for reviews
const reviewsArray = require("../data/reviews.json");
const { Review } = require("./review");

// Delete all existing reviews
Review.deleteMany({})
  .then(() => {
    console.log("Current reviews are removed!");

    // Transform the JSON array into individual review documents
    const transformedReviews = reviewsArray.map((review) => ({
      reviewId: review.reviewId,
      productId: review.productId,
      userId: review.userId,
      rating: review.rating,
      reviewText: review.reviewText,
      photos: review.photos || [],
      timestamp: new Date(review.timestamp),
    }));

    // Insert the transformed reviews
    return Review.insertMany(transformedReviews);
  })
  .then(() => {
    console.log("New reviews are saved!");
    process.exit();
  })
  .catch((error) => {
    console.log("Error:", error.message);
    process.exit(1);
  });
