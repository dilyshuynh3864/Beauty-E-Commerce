require("dotenv").config();
const mongoose = require("mongoose");
const reviewsArray = require("../data/reviews.json");
const { Review } = require("./review");

const MONGODB_URI = process.env.MONGODB_URI;

async function seedReviews() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Delete all existing reviews
    const deleteResult = await Review.deleteMany({});
    console.log(`🗑️  Deleted ${deleteResult.deletedCount} existing reviews`);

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
    const insertResult = await Review.insertMany(transformedReviews);
    console.log(`✅ Inserted ${insertResult.length} reviews into MongoDB`);
    console.log("🎉 Reviews seeding completed successfully!");

    // Disconnect from MongoDB
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding reviews:", error.message);
    process.exit(1);
  }
}

seedReviews();
