require("dotenv").config();
const mongoose = require("mongoose");
const MONGODB_URI = process.env.MONGODB_URI;

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("Connected to MongoDB Atlas"))
  .catch((error) => console.log(error.message));

const reviewSchema = new mongoose.Schema({
  reviewId: { type: String, unique: true, required: true },
  productId: { type: String, required: true },
  userId: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  reviewText: { type: String, required: true },
  photos: [String],
  timestamp: { type: Date, default: Date.now },
});

const Review = mongoose.model("Review", reviewSchema);
module.exports = { Review };
